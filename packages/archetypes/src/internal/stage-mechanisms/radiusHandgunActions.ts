import type { HandgunActionsDrawn } from "./HandgunActionsDrawn";
import { HANDGUN_ACTIONS_ESTIMATES } from "./HANDGUN_ACTIONS_ESTIMATES";

/**
 * A revolver's sight radius where its maker gives none: from the rear sight's
 * groove over the cylinder's rear to the front sight at the muzzle.
 * Parameter d: The revolver's dimensions, its length and barrel drawn or read.
 * Returns: The sight radius, metres.
 */
export function radiusHandgunActions(d: HandgunActionsDrawn): number {
  return d.barrel! + HANDGUN_ACTIONS_ESTIMATES.cylinder;
}
