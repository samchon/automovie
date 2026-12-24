import type { IAutoMovieJointLimitClinical } from "./IAutoMovieJointLimitClinical";
import type { IAutoMovieJointLimitFree } from "./IAutoMovieJointLimitFree";

/** The limits a spherical joint may carry. */
export type IAutoMovieJointLimitRotation =
  | IAutoMovieJointLimitClinical
  | IAutoMovieJointLimitFree;
