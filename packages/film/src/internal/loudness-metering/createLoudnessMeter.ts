import type { IAutoMovieLoudnessMeter } from "@automovie/interface";

import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { createLoudnessMeterState } from "./createLoudnessMeterState";
import { measureLoudnessState } from "./measureLoudnessState";
import { pushLoudnessSamples } from "./pushLoudnessSamples";

/**
 * Create a loudness meter for a stream of interleaved samples at any rate.
 *
 * @todo The plan of a mix has one rate and two channels. Once it declares its
 * rate and a layout of loudspeakers, the meter takes the layout and weighs each
 * channel by its place, as ITU-R BS.1770 states.
 */
export function createLoudnessMeter(
  channels: 1 | 2,
  sampleRate: number,
): IAutoMovieLoudnessMeter {
  const state: ILoudnessMeterState = createLoudnessMeterState(channels, sampleRate, true);
  return {
    push: (samples: ArrayLike<number>): void =>
      pushLoudnessSamples(state, samples),
    measure: (): IAutoMovieLoudnessMeter.IMeasurement =>
      measureLoudnessState(state),
  };
}
