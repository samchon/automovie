import type { IAutoMovieQuaternion } from "@automovie/interface";

/** A two-bone limb posed in closed form at a swivel and a bend branch. */
export interface IHumanArmClosedFormPose {
  /** The bend branch, an index into the target's branches. */
  branch: number;

  /** The swivel about the root-to-target line, degrees. */
  swivel: number;

  /** Metres between the branch's reach and the target; 0 where it reaches. */
  shortfall: number;

  /** The root's bone-local rotation, aimed and turned by the swivel. */
  upper: IAutoMovieQuaternion;

  /** The mid joint's bone-local rotation, turned by the hinge angle. */
  lower: IAutoMovieQuaternion;
}
