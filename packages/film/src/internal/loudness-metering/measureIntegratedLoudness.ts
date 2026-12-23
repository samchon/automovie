import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { createLoudnessMeterState } from "./createLoudnessMeterState";
import { integratedLoudnessOf } from "./integratedLoudnessOf";
import { pushLoudnessSamples } from "./pushLoudnessSamples";

/*
 * Integrated loudness of an interleaved stereo buffer, or null below the
 * absolute gate.
 */
export function measureIntegratedLoudness(pcm: Float32Array, sampleRate: number): number | null {
  const state: ILoudnessMeterState = createLoudnessMeterState(2, sampleRate, false);
  pushLoudnessSamples(state, pcm);
  return integratedLoudnessOf(state);
}
