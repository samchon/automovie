import type { IKneelFootKey } from "./IKneelFootKey";
import { KNEEL_TOE_STRIKE_SHARE } from "./KNEEL_TOE_STRIKE_SHARE";
import { isKneelFootStill } from "./isKneelFootStill";

/**
 * When a foot's trajectory starts, as a share of its phase: `1 - STRIKE` for a
 * foot that moves off a heel-up stance on its toes, the phase's start
 * otherwise.
 * Parameter from: The foot's entry key.
 * Parameter to: The foot's exit key.
 * Returns: The share.
 */
export function kneelFootDeparture(
  from: IKneelFootKey,
  to: IKneelFootKey,
): number {
  return !isKneelFootStill(from, to) && from.pitch < 0
    ? 1 - KNEEL_TOE_STRIKE_SHARE
    : 0;
}
