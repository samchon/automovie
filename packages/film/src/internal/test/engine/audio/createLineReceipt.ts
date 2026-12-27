import type { IAutoMovieProductionTtsReceipt } from "@automovie/interface";

/**
 * The admitted receipt of a line, which film sound carries and of which it reads only the
 * digest.
 */
export function createLineReceipt(
  line: string,
  samples: Float32Array,
  digit: string = "a",
): IAutoMovieProductionTtsReceipt {
  return {
    version: 7,
    line,
    text: "hello",
    cacheKey: `sha256:${"0".repeat(64)}`,
    model: "fixture/speech-model",
    modelRevision: "0123456789abcdef0123456789abcdef01234567",
    conditioning: { mode: "voice", voice: "fixture-voice" },
    inferenceArguments: { speed: 1 },
    generatorProvenance: {
      cost: "local compute",
      consumer: { kind: "dialogue-synthesis", reason: "test fixture line" },
    },
    generatedAt: "2026-11-23T00:00:00.000Z",
    sourceSampleRate: 48_000,
    sourceSamples: samples.length,
    pcmDigest: `sha256:${digit.repeat(64)}`,
    runtimeAssets: [],
  };
}
