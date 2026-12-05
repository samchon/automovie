import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IArticulation } from "./IArticulation";

/**
 * The chain's articulation a fit stays near, with its weight.
 */
export interface IReference {
  /** The root joint's reference record; absent for none. */
  upper: IAutoMovieJointPose | undefined;

  /** The mid joint's reference record; absent for none. */
  lower: IAutoMovieJointPose | undefined;

  /** The reference's weight against the target. */
  weight: number;

  /**
   * The articulation whose mid frame the fit reads as the reference; absent to
   * read the source's own.
   */
  joints: IArticulation | undefined;
}
