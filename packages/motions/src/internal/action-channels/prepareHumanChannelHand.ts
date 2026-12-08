import type { AutoMovieMotionHumanChannelClaim } from "@automovie/interface";

import type { IHumanChannelHand } from "./IHumanChannelHand";
import { humanChannelClaims } from "./humanChannelClaims";

/**
 * Prepare a hand's claim: the whole hand, and each digit claimed by name or
 * by its whole hand.
 */
export function prepareHumanChannelHand(
  owned: readonly AutoMovieMotionHumanChannelClaim[],
  left: boolean,
): IHumanChannelHand {
  return {
    hand: owned.includes(left ? "leftHand" : "rightHand"),
    thumb: humanChannelClaims(owned, left ? "leftThumb" : "rightThumb"),
    index: humanChannelClaims(owned, left ? "leftIndex" : "rightIndex"),
    middle: humanChannelClaims(owned, left ? "leftMiddle" : "rightMiddle"),
    ring: humanChannelClaims(owned, left ? "leftRing" : "rightRing"),
    little: humanChannelClaims(owned, left ? "leftLittle" : "rightLittle"),
  };
}
