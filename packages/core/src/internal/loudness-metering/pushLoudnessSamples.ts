import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { LOUDNESS_SUB_BLOCK } from "./LOUDNESS_SUB_BLOCK";
import { advanceTruePeakRing } from "./advanceTruePeakRing";
import { weighKFilter } from "./weighKFilter";

export function pushLoudnessSamples(
  state: ILoudnessMeterState,
  samples: ArrayLike<number>,
): void {
  const history: Float64Array | null = state.history;
  for (let index: number = 0; index < samples.length; ++index) {
    const x: number = samples[index]!;
    const weighted: number = weighKFilter(state.filter, state.channel, x);
    state.subBlockEnergy += weighted * weighted;
    state.totalEnergy += weighted * weighted;
    if (history !== null)
      state.peak = Math.max(
        state.peak,
        Math.abs(x),
        advanceTruePeakRing(history, state.cursor, state.channel, x),
      );
    if (++state.channel < state.channels) continue;
    state.channel = 0;
    ++state.frames;
    if (++state.subBlockFrames === LOUDNESS_SUB_BLOCK) {
      state.subBlocks.push(state.subBlockEnergy / LOUDNESS_SUB_BLOCK);
      state.subBlockEnergy = 0;
      state.subBlockFrames = 0;
    }
  }
}
