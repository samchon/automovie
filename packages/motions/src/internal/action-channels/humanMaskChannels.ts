import type { AutoMovieMotionHumanChannel } from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "./HUMAN_CHANNEL_ORDER";

/**
 * The channels of a mask, in their order.
 *
 * @param mask The mask.
 * @returns Each channel whose bit the mask sets, in `HUMAN_CHANNEL_ORDER`.
 */
export function humanMaskChannels(mask: number): AutoMovieMotionHumanChannel[] {
  return HUMAN_CHANNEL_ORDER.filter(
    (_: AutoMovieMotionHumanChannel, place: number): boolean =>
      (mask & (1 << place)) !== 0,
  );
}
