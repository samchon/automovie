import type { IAutoMoviePartFrame } from "./IAutoMoviePartFrame";

/** Evaluated port frames and control coordinates of a part-model pose in model coordinates. */
export interface IAutoMoviePartPose {
  /** Requested public port frames in metres and right-handed unit quaternions. */
  readonly ports: Readonly<Record<string, IAutoMoviePartFrame>>;

  /** Requested public control values in their declared units (degrees for hinges, metres for slides). */
  readonly values: Readonly<Record<string, number>>;
}
