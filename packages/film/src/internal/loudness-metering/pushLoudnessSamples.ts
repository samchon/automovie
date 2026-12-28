import { TRUE_PEAK_L1_BOUND } from "../sound-limiting/TRUE_PEAK_L1_BOUND";
import { TRUE_PEAK_TAP_COUNT } from "../sound-limiting/TRUE_PEAK_TAP_COUNT";
import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { advanceTruePeakRing } from "./advanceTruePeakRing";
import { weighKFilter } from "./weighKFilter";

/**
 * Add interleaved samples to a meter. A stream may be split anywhere.
 *
 * The interpolants are read only while one of them can still exceed the peak,
 * which needs a loud enough sample in the window.
 */
export function pushLoudnessSamples(
  state: ILoudnessMeterState,
  samples: ArrayLike<number>,
): void {
  const { channels, weights, filter, weighting, history, cursor, quiet, subBlocks }: ILoudnessMeterState = state;
  for (let index: number = 0; index < samples.length; ++index) {
    const channel: number = state.channel;
    const x: number = samples[index]!;
    const weight: number = weights[channel]!;
    if (weight !== 0) {
      const weighted: number = weighKFilter(filter, weighting, channel, x);
      const energy: number = weighted * weighted * weight;
      state.subBlockEnergy += energy;
      state.totalEnergy += energy;
    }
    if (history) {
      const size: number = Math.abs(x);
      if (size > state.peak) state.peak = size;
      quiet[channel] =
        size * TRUE_PEAK_L1_BOUND > state.peak ? 0 : quiet[channel]! + 1;
      const between: number = advanceTruePeakRing(
        history,
        cursor,
        channel,
        x,
        quiet[channel]! < TRUE_PEAK_TAP_COUNT,
      );
      if (between > state.peak) state.peak = between;
    }
    if (channel + 1 < channels) {
      state.channel = channel + 1;
      continue;
    }
    state.channel = 0;
    ++state.frames;
    ++state.subBlockFrames;
    // A rate that ten does not divide keeps its block ends on the clock.
    if (state.frames === state.nextSubBlockFrame) {
      subBlocks.push(state.subBlockEnergy / state.subBlockFrames);
      state.subBlockEnergy = 0;
      state.subBlockFrames = 0;
      state.nextSubBlockFrame = Math.round(
        ((subBlocks.length + 1) * state.sampleRate) / 10,
      );
    }
  }
}
