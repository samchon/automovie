import type { IAutoMovieQuaternion } from "@automovie/interface";

export interface IHingedArmSwivelPoseResult {
  /** Bone-local root rotation, aimed and turned by the swivel. */
  upper: IAutoMovieQuaternion;

  /** Bone-local mid rotation, turned by the hinge angle. */
  lower: IAutoMovieQuaternion;
}
