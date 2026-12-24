import type { IAutoMovieSoundLayout } from "@automovie/interface";

import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { createLoudnessMeterState } from "./createLoudnessMeterState";
import { integratedLoudnessOf } from "./integratedLoudnessOf";
import { pushLoudnessSamples } from "./pushLoudnessSamples";

/*
 * Integrated loudness of an interleaved buffer, or null below the absolute gate.
 */
export function measureIntegratedLoudness(
  pcm: Float32Array,
  sampleRate: number,
  channels: number | readonly IAutoMovieSoundLayout.ISpeaker[] = 2,
): number | null {
  const state: ILoudnessMeterState = createLoudnessMeterState(
    channels,
    sampleRate,
    false,
  );
  pushLoudnessSamples(state, pcm);
  return integratedLoudnessOf(state);
}
