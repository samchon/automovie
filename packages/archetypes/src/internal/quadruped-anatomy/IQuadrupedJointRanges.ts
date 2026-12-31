import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointLimit,
  IAutoMovieRigRange,
} from "@automovie/interface";

/**
 * A bar's range about each clinical axis: degrees from rest, or from another
 * direction that the limit states. All three are stated, since a ball joint
 * turns freely about an axis without a range.
 */
export interface IQuadrupedJointRanges {
  /** Positive swings the far end of a hanging bar backward. */
  flexion: IAutoMovieModelDeclaration.IBind<IAutoMovieRigRange | IAutoMovieModelJointLimit, never>;

  /** The turn square to flexion and to the bar. */
  abduction: IAutoMovieModelDeclaration.IBind<IAutoMovieRigRange, never>;

  /** The turn about the bar. */
  twist: IAutoMovieModelDeclaration.IBind<IAutoMovieRigRange, never>;
}
