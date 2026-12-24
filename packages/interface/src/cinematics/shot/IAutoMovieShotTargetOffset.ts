import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieVector3 } from "../../geometry";

/** A point in a moving frame. */
export interface IAutoMovieShotTargetOffset {
  readonly location?: IAutoMovieCompilerLocation;
  /** Metres in the named local frame. Omit for the origin. */
  readonly offset?: IAutoMovieVector3;
}
