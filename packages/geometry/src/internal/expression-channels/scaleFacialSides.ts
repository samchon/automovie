import type {
  AutoMovieFacialControlChannel,
  IAutoMovieFacialAsymmetry,
} from "@automovie/interface";

import { FACIAL_CHANNEL_LAYOUT } from "./FACIAL_CHANNEL_LAYOUT";
import type { IFacialChannelPlace } from "./IFacialChannelPlace";

/** Scale the two sides of a face apart, and stop every channel at 0 and at 1. */
export function scaleFacialSides(
  weights: ReadonlyMap<AutoMovieFacialControlChannel, number>,
  asymmetry: IAutoMovieFacialAsymmetry | undefined,
): Map<AutoMovieFacialControlChannel, number> {
  const scaled: Map<AutoMovieFacialControlChannel, number> = new Map();
  for (const [channel, weight] of weights) {
    const { side }: IFacialChannelPlace = FACIAL_CHANNEL_LAYOUT[channel];
    const factor: number = side && asymmetry ? 1 + asymmetry[side] : 1;
    scaled.set(channel, Math.min(1, Math.max(0, factor * weight)));
  }
  return scaled;
}
