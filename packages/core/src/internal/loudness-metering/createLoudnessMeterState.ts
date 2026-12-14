import { TRUE_PEAK_TAP_COUNT } from "../sound-limiting/TRUE_PEAK_TAP_COUNT";
import type { ILoudnessMeterState } from "./ILoudnessMeterState";

export function createLoudnessMeterState(
  channels: 1 | 2,
  trackPeak: boolean,
): ILoudnessMeterState {
  return {
    channels,
    filter: new Float64Array(channels * 8),
    history: trackPeak
      ? new Float64Array(channels * TRUE_PEAK_TAP_COUNT * 2)
      : null,
    cursor: new Int32Array(trackPeak ? channels : 0),
    subBlocks: [],
    subBlockEnergy: 0,
    subBlockFrames: 0,
    totalEnergy: 0,
    frames: 0,
    channel: 0,
    peak: 0,
  };
}
