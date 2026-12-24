import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

// Both corrections use the entry basis. Apply lower about the middle joint
// first, then upper about the root. The result is a candidate for joint and
// clearance checks, even when the measured point error is zero.
export interface ILimbCandidate {
  readonly success: true;
  readonly upper: IAutoMovieQuaternion;
  readonly lower: IAutoMovieQuaternion;
  /** Signed correction about the supplied hinge, only for a full-weight fit. */
  readonly hingeDegrees?: number;
  readonly middle: IAutoMovieVector3;
  readonly end: IAutoMovieVector3;
  readonly reachError: number;
  readonly limited: boolean;
  readonly positionError: number;
}
