import type { IAutoMovieLoudnessMeter } from "@automovie/interface";

import { TRUE_PEAK_TAP_COUNT } from "../sound-limiting/TRUE_PEAK_TAP_COUNT";
import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { advanceTruePeakRing } from "./advanceTruePeakRing";
import { integratedLoudnessOf } from "./integratedLoudnessOf";
import { peakDecibels } from "./peakDecibels";

export function measureLoudnessState(
  state: ILoudnessMeterState,
  final: boolean = false,
): IAutoMovieLoudnessMeter.IMeasurement {
  let truePeak: number = state.peak;
  if (state.history !== null) {
    // Measuring a prefix must leave a partial frame and its ring intact.
    const ring: Float64Array = final ? state.history : state.history.slice();
    const at: Int32Array = final ? state.cursor : state.cursor.slice();
    for (let step: number = 0; step < TRUE_PEAK_TAP_COUNT / 2; ++step)
      for (let c: number = 0; c < state.channels; ++c)
        truePeak = Math.max(truePeak, advanceTruePeakRing(ring, at, c, 0));
  }
  return {
    integratedLufs: integratedLoudnessOf(state),
    truePeakDbtp: peakDecibels(truePeak),
    sampleFrames: state.frames,
  };
}
