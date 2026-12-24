import type {
  IAutoMovieLoudnessMeter,
  IAutoMovieSoundLayout,
} from "@automovie/interface";

import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { createLoudnessMeterState } from "./createLoudnessMeterState";
import { measureLoudnessState } from "./measureLoudnessState";
import { pushLoudnessSamples } from "./pushLoudnessSamples";

/**
 * Create a loudness meter for a stream of interleaved samples at any rate, from
 * the loudspeakers that play its channels or from their number alone.
 */
export function createLoudnessMeter(
  channels: number | readonly IAutoMovieSoundLayout.ISpeaker[],
  sampleRate: number,
): IAutoMovieLoudnessMeter {
  const state: ILoudnessMeterState = createLoudnessMeterState(
    channels,
    sampleRate,
    true,
  );
  return {
    push: (samples: ArrayLike<number>): void =>
      pushLoudnessSamples(state, samples),
    measure: (): IAutoMovieLoudnessMeter.IMeasurement =>
      measureLoudnessState(state),
  };
}
