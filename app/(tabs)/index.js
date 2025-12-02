import Paho from 'paho-mqtt';
import { useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';

// --- CONFIGURAÇÕES ---
// Deve ser O MESMO tópico que está no código do 'Wokwi
const TOPIC = 'academia/seu_nome/contador';

// Configuração do Cliente MQTT (Usando WebSockets na porta 8000)
// O ID do cliente deve ser aleatório para não desconectar outros
const client = new Paho.Client(
  'broker.hivemq.com',
  8000,
  `app-gym-${parseInt(Math.random() * 1000)}`
);

export default function App() {
  const [reps, setReps] = useState(0);
  const [status, setStatus] = useState('Aguardando...');
  const [connected, setConnected] = useState(false);
  const [lastMessageTime, setLastMessageTime] = useState(null);

  useEffect(() => {
    // Função chamada quando conecta com sucesso
    const onConnect = () => {
      console.log('Conectado ao Broker MQTT via WebSocket!');
      setConnected(true);
      setStatus('Pronto. Inicie o exercício.');
      client.subscribe(TOPIC);
    };

    // Função chamada se a conexão cair
    const onConnectionLost = (responseObject) => {
      if (responseObject.errorCode !== 0) {
        console.log('Conexão perdida:', responseObject.errorMessage);
        setConnected(false);
        setStatus('Desconectado');
      }
    };

    // Função chamada quando chega uma mensagem do ESP32
    const onMessageArrived = (message) => {
      try {
        console.log('Mensagem recebida:', message.payloadString);
        const data = JSON.parse(message.payloadString);

        // Atualiza a tela com os dados do JSON
        setReps(data.reps);

        if (data.status === 'ativo') {
          setStatus('Em atividade...');
        } else if (data.status === 'repouso') {
          setStatus('Série Finalizada');
        }

        // Piscar visual ou log de tempo
        setLastMessageTime(new Date().toLocaleTimeString());

      } catch (error) {
        console.log('Erro ao ler JSON:', error);
      }
    };

    // Configura os callbacks do cliente
    client.onConnectionLost = onConnectionLost;
    client.onMessageArrived = onMessageArrived;

    // Tenta conectar
    console.log('Tentando conectar...');
    client.connect({
      onSuccess: onConnect,
      useSSL: false, // HiveMQ publico websocket geralmente é sem SSL ou auto
      timeout: 3
    });

    // Cleanup ao fechar o app
    return () => {
      if (client.isConnected()) {
        client.disconnect();
      }
    };
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#121212" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>IOT GYM COUNTER</Text>
        <View style={styles.connectionBadge}>
          <View style={[styles.dot, { backgroundColor: connected ? '#00E676' : '#FF3D00' }]} />
          <Text style={styles.connectionText}>
            {connected ? 'ONLINE' : 'OFFLINE'}
          </Text>
        </View>
      </View>

      <View style={styles.mainContent}>
        {/* Círculo do Contador */}
        <View style={[styles.counterCircle, connected ? styles.circleActive : styles.circleInactive]}>
          <Text style={styles.counterLabel}>REPETIÇÕES</Text>
          <Text style={styles.counterValue}>{reps}</Text>
        </View>

        {/* Status */}
        <View style={styles.statusBox}>
          <Text style={styles.statusTitle}>STATUS ATUAL</Text>
          <Text style={styles.statusValue}>{status}</Text>
          {lastMessageTime && (
            <Text style={styles.lastUpdate}>Última leitura: {lastMessageTime}</Text>
          )}
        </View>
      </View>

      {!connected && (
        <View style={styles.loadingFooter}>
          <ActivityIndicator size="small" color="#fff" />
          <Text style={{ color: '#fff', marginLeft: 10 }}>Reconectando ao servidor...</Text>
        </View>
      )}

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  header: {
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  connectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  connectionText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  mainContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterCircle: {
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
    backgroundColor: '#1E1E1E',
    elevation: 10,
  },
  circleActive: {
    borderColor: '#00E676', // Verde Neon
    shadowColor: '#00E676',
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  circleInactive: {
    borderColor: '#333',
  },
  counterLabel: {
    color: '#888',
    fontSize: 14,
    letterSpacing: 2,
    marginBottom: 5,
  },
  counterValue: {
    color: '#fff',
    fontSize: 90,
    fontWeight: 'bold',
  },
  statusBox: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#1E1E1E',
    borderRadius: 15,
    width: '80%',
  },
  statusTitle: {
    color: '#555',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  statusValue: {
    color: '#00E676',
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  lastUpdate: {
    color: '#444',
    fontSize: 10,
    marginTop: 10,
  },
  loadingFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    padding: 20,
  }
});