import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanCarriedCouplingFit,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/*
 * A carried key pose registered about its resting contact: the borne resting
 * region put exactly on the bearer's and the turn about that point fitted to
 * the row's hold places. The stance fit (`HumanCarriedCouplingFit`) changes the
 * bearer's stance and the borne legs and registers each trial here.
 */

/*
 * A registration and the borne key pose's bones it was read on.
 */
export interface IHumanCarriedCouplingRigidRead {
  /*
   * The rigid placement about the resting contact.
   */
  fit: IAutoMovieMotionHumanCarriedCouplingFit.IFit;

  /*
   * The borne key pose's resolved bones, at the origin before the placement.
   */
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
}
