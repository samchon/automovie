import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One shoulder blade at rest in model space, before the shared root
 * translation.
 */
export interface IQuadrupedScapulaJoint {
  /** The rotation centre. */
  pivot: IAutoMovieVector3;
  /** The shoulder joint at rest. */
  glenoid: IAutoMovieVector3;
}
