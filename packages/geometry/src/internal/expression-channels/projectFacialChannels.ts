import type {
  AutoMovieFacialControlChannel,
  IAutoMovieBlendshapeChannel,
} from "@automovie/interface";

import { FACIAL_CHANNEL_PROJECTION } from "./FACIAL_CHANNEL_PROJECTION";
import type { IFacialProjection } from "./IFacialProjection";

/**
 * Write the additions a face lacks onto the base channels they stand for.
 *
 * A projected weight adds to the weight already on the base channel, and the
 * sum stops at 1, so a raise of both inner brows is the raise of the whole
 * inner brow. A base channel first written by a projection follows the listed
 * ones.
 */
export function projectFacialChannels(
  channels: readonly IAutoMovieBlendshapeChannel[],
  carries: (channel: AutoMovieFacialControlChannel) => boolean,
): IFacialProjection {
  const weights: Map<AutoMovieFacialControlChannel, number> = new Map();
  const unmapped: AutoMovieFacialControlChannel[] = [];
  for (const { channel, weight } of channels) {
    if (!(channel in FACIAL_CHANNEL_PROJECTION) || carries(channel)) {
      weights.set(channel, (weights.get(channel) ?? 0) + weight);
      continue;
    }
    const row: (typeof FACIAL_CHANNEL_PROJECTION)[keyof typeof FACIAL_CHANNEL_PROJECTION] =
      FACIAL_CHANNEL_PROJECTION[channel as keyof typeof FACIAL_CHANNEL_PROJECTION];
    if (row.length === 0) unmapped.push(channel);
    for (const [base, factor] of row)
      weights.set(base, (weights.get(base) ?? 0) + factor * weight);
  }
  return {
    channels: Array.from(
      weights,
      ([channel, weight]): IAutoMovieBlendshapeChannel => ({
        channel,
        weight: Math.min(1, weight),
      }),
    ),
    unmapped,
  };
}
