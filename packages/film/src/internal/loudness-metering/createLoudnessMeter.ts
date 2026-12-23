import type { IAutoMovieLoudnessMeter } from "@automovie/interface";

import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { createLoudnessMeterState } from "./createLoudnessMeterState";
import { measureLoudnessState } from "./measureLoudnessState";
import { pushLoudnessSamples } from "./pushLoudnessSamples";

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
