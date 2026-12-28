import type { IAutoMovieSoundLayout } from "@automovie/interface";

import { TRUE_PEAK_TAP_COUNT } from "../sound-limiting/TRUE_PEAK_TAP_COUNT";
import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { channelWeights } from "./channelWeights";
import { prepareKWeighting } from "./prepareKWeighting";

export function createLoudnessMeterState(
  speakers: number | readonly IAutoMovieSoundLayout.ISpeaker[],
  sampleRate: number,
  trackPeak: boolean,
): ILoudnessMeterState {
  const weights: number[] = channelWeights(speakers);
  const channels: number = weights.length;
  return {
    channels,
    weights,
    sampleRate,
    weighting: prepareKWeighting(sampleRate),
    filter: new Float64Array(channels * 8),
    history: trackPeak
      ? new Float64Array(channels * TRUE_PEAK_TAP_COUNT * 2)
      : null,
    cursor: new Int32Array(trackPeak ? channels : 0),
    quiet: new Int32Array(channels).fill(TRUE_PEAK_TAP_COUNT),
    subBlocks: [],
    nextSubBlockFrame: Math.round(sampleRate / 10),
    subBlockEnergy: 0,
    subBlockFrames: 0,
    totalEnergy: 0,
    frames: 0,
    channel: 0,
    peak: 0,
  };
}
