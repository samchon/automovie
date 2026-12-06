import type { AutoMovieMotionHumanChannel } from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "./HUMAN_CHANNEL_ORDER";

/**
 * A channel's bit in a channel mask: the bit of its place in
 * `HUMAN_CHANNEL_ORDER`, so every owned channel fits in one integer.
 *
 * @param channel The channel.
 * @returns Its bit.
 */
export function humanChannelBit(channel: AutoMovieMotionHumanChannel): number {
  return 1 << HUMAN_CHANNEL_ORDER.indexOf(channel);
}
