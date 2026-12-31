import type { IAutoMovieSoundLayout } from "@automovie/interface";

import { TRUE_PEAK_TAP_COUNT } from "../sound-limiting/TRUE_PEAK_TAP_COUNT";
import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { channelWeights } from "./channelWeights";
import { prepareKWeighting } from "./prepareKWeighting";

export function createLoudnessMeterState(
  speakers: number | readonly IAutoMovieSoundLayout.ISpeaker[],
  sampleRate: number,
  trackPeak: boolean,
  reserve?: (bytes: number) => void,
): ILoudnessMeterState {
  const weights: number[] = channelWeights(speakers);
  const channels: number = weights.length;
  const history: number = trackPeak ? channels * TRUE_PEAK_TAP_COUNT * 2 : 0;
  const cursors: number = trackPeak ? channels : 0;
  reserve?.(
    (channels * 8 + history) * Float64Array.BYTES_PER_ELEMENT +
      2 * cursors * Int32Array.BYTES_PER_ELEMENT,
  );
  return {
    channels,
    weights,
    sampleRate,
    weighting: prepareKWeighting(sampleRate),
    filter: new Float64Array(channels * 8),
    history: trackPeak ? new Float64Array(history) : null,
    cursor: new Int32Array(cursors),
    quiet: new Int32Array(cursors).fill(TRUE_PEAK_TAP_COUNT),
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
