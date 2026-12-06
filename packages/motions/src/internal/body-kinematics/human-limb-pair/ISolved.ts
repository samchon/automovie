import type { ISolvedCoupled } from "./ISolvedCoupled";
import type { ISolvedStanding } from "./ISolvedStanding";

/**
 * A pair's fit as far as it is the same whichever of the pair and its mirror
 * image is solved: the fitted pair where the arms' own fits stand, or the
 * coupled problem of arms that meet, whose solve depends on the arms' order.
 */
export type ISolved = ISolvedStanding | ISolvedCoupled;
