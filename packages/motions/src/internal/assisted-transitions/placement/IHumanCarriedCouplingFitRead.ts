import type { IAutoMovieMotionHumanCarriedCouplingFit } from "@automovie/interface";

import type { HumanCarriedCouplingFitBones } from "./HumanCarriedCouplingFitBones";

/*
 * The key pose of a coupled carry placed on its bearer: the bearer's stance and
 * the borne legs changed least from the upright bearer and the carry's own legs
 * so every hold's wrist goal lies within its arm, the borne resting region
 * exactly on the bearer's, its turn about that point fitted to the row's hold
 * places. `HumanCarriedCoupling` builds the coupling on it.
 */

/**
 * The successful registration and the same two bone maps it used to judge
 * reach.
 */
export interface IHumanCarriedCouplingFitRead {
  /**
   * The placement from the borne key pose to the bearer's stance.
   */
  fit: IAutoMovieMotionHumanCarriedCouplingFit.IFit;

  /**
   * The borne bones at the origin in the key pose, before placement.
   */
  mine: HumanCarriedCouplingFitBones;

  /**
   * The bearer bones at the origin in the fitted stance.
   */
  theirs: HumanCarriedCouplingFitBones;
}
