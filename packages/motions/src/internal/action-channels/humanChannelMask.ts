import type { AutoMovieMotionHumanChannel } from "@automovie/interface";

import { humanChannelBit } from "./humanChannelBit";

/**
 * The mask of channels: the union of each channel's bit.
 *
 * @param channels The channels, in any order, repeats allowed.
 * @returns Their mask.
 */
export function humanChannelMask(
  channels: readonly AutoMovieMotionHumanChannel[],
): number {
  let result: number = 0;
  for (const channel of channels) result |= humanChannelBit(channel);
  return result;
}
