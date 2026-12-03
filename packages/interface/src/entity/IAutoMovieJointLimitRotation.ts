import type { IAutoMovieJointLimitClinical } from "./IAutoMovieJointLimitClinical";
import type { IAutoMovieJointLimitCone } from "./IAutoMovieJointLimitCone";
import type { IAutoMovieJointLimitFree } from "./IAutoMovieJointLimitFree";
import type { IAutoMovieJointLimitSwingTwist } from "./IAutoMovieJointLimitSwingTwist";

/** The limits a spherical joint may carry. */
export type IAutoMovieJointLimitRotation =
  | IAutoMovieJointLimitClinical
  | IAutoMovieJointLimitSwingTwist
  | IAutoMovieJointLimitCone
  | IAutoMovieJointLimitFree;
