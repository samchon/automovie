import type { IKneelFootKey } from "./IKneelFootKey";
import { KNEEL_TOE_STRIKE_SHARE } from "./KNEEL_TOE_STRIKE_SHARE";
import { isKneelFootStill } from "./isKneelFootStill";

/**
 * When a foot's trajectory ends, as a share of its phase: `STRIKE` for a foot
 * that moves and lands heel up on its toes, the phase's end otherwise.
 * Parameter from: The foot's entry key.
 * Parameter to: The foot's exit key.
 * Returns: The share.
 */
export function kneelFootArrival(
  from: IKneelFootKey,
  to: IKneelFootKey,
): number {
  return !isKneelFootStill(from, to) && to.pitch < 0
    ? KNEEL_TOE_STRIKE_SHARE
    : 1;
}
