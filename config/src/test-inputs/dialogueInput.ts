/**
 * Prepare one mono IEEE Float32 WAVE and the request that produced it.
 * The receipt owner hashes the data view before editing a receipt in a test.
 */
export function dialogueInput(text: string, samples: Float32Array, sampleRate: number) {
  const pcm = new Uint8Array(44 + samples.byteLength);
  const wave = Buffer.from(pcm.buffer);
  const data = pcm.subarray(44);
  wave.write("RIFF", 0, "ascii");
  wave.writeUInt32LE(36 + data.length, 4);
  wave.write("WAVEfmt ", 8, "ascii");
  wave.writeUInt32LE(16, 16);
  wave.writeUInt16LE(3, 20);
  wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(sampleRate, 24);
  wave.writeUInt32LE(sampleRate * 4, 28);
  wave.writeUInt16LE(4, 32);
  wave.writeUInt16LE(32, 34);
  wave.write("data", 36, "ascii");
  wave.writeUInt32LE(data.length, 40);
  for (let i = 0; i < samples.length; ++i)
    wave.writeFloatLE(samples[i]!, 44 + i * 4);
  return {
    pcm, data,
    request: {
      text,
      model: "fixture/speech-model",
      modelRevision: "0123456789abcdef0123456789abcdef01234567",
      conditioning: { mode: "voice", voice: "fixture-voice" } as const,
      inferenceArguments: { speed: 1, seed: 7, normalize: true },
    },
    generatorProvenance: {
      cost: "local compute",
      consumer: { kind: "dialogue-synthesis", reason: "test fixture line" },
    } as const,
    generatedAt: "2026-11-23T00:00:00.000Z",
    sourceSampleRate: sampleRate,
    sourceSamples: samples.length,
  };
}
