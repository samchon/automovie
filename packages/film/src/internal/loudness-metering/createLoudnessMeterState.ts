import { TRUE_PEAK_TAP_COUNT } from "../sound-limiting/TRUE_PEAK_TAP_COUNT";
import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { prepareKWeighting } from "./prepareKWeighting";

export function createLoudnessMeterState(
  channels: 1 | 2,
  sampleRate: number,
  trackPeak: boolean,
): ILoudnessMeterState {
  return {
    channels,
    sampleRate,
    weighting: prepareKWeighting(sampleRate),
    filter: new Float64Array(channels * 8),
    history: trackPeak
      ? new Float64Array(channels * TRUE_PEAK_TAP_COUNT * 2)
      : null,
    cursor: new Int32Array(trackPeak ? channels : 0),
    quiet: new Int32Array(channels).fill(TRUE_PEAK_TAP_COUNT),
    subBlocks: [],
    subBlockEnergy: 0,
    subBlockFrames: 0,
    totalEnergy: 0,
    frames: 0,
    channel: 0,
    peak: 0,
  };
}
