import type { IAutoMovieAngleRange } from "../skeleton/IAutoMovieAngleRange";

/** A range of its own for each turn of a spherical joint. */
export interface IAutoMovieJointLimitClinical {
  /** The variant. */
  type: "clinical";

  /** The ranges, degrees. */
  constraint: IAutoMovieJointLimitClinical.IRanges;
}
export namespace IAutoMovieJointLimitClinical {
  /** The range of each axis, or `null` where the joint does not turn about it. */
  export interface IRanges {
    /** The first swing. */
    flexion: IAutoMovieAngleRange | null;

    /** The second swing. */
    abduction: IAutoMovieAngleRange | null;

    /** The turn about the link's own length. */
    twist: IAutoMovieAngleRange | null;
  }
}
