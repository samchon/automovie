import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";

/**
 * A revolver's sight radius where its maker gives none: from the rear sight's
 * groove over the cylinder's rear to the front sight at the muzzle.
 * Parameter d: The revolver's dimensions, its length and barrel drawn or read.
 * Returns: The sight radius, metres.
 */
export function radius(d: Drawn): number {
  return d.barrel! + ESTIMATES.cylinder;
}
