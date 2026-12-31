import type {
  IAutoMovieSoundLayout,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { integratedLoudnessOf } from "./integratedLoudnessOf";
import { pushLoudnessSamples } from "./pushLoudnessSamples";
import { withLoudnessMeter } from "./withLoudnessMeter";

/*
 * Integrated loudness of an interleaved buffer, or null below the absolute gate.
 */
export function measureIntegratedLoudness(
  pcm: Float32Array,
  sampleRate: number,
  channels: number | readonly IAutoMovieSoundLayout.ISpeaker[] = 2,
  work?: IAutoMovieWorkObserver,
  gain: number = 1,
): number | null {
  return withLoudnessMeter(channels, sampleRate, false, work, (state) => {
    work?.debit("operations", pcm.length);
    work?.debit("traversed", pcm.byteLength);
    pushLoudnessSamples(state, pcm);
    return integratedLoudnessOf(state, gain);
  });
}
