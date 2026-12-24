import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieFrameReference } from "../../staging";

/**
 * A place in the staging of the scene that the camera follows: a link or a site of a
 * body, its middle of mass, a place between two others or one beside any of them.
 */
export interface IAutoMovieShotTargetFrame {
  readonly type: "frame";
  readonly location?: IAutoMovieCompilerLocation;

  /** The target is its origin. An offset from it is the term `offset`. */
  readonly frame: IAutoMovieFrameReference;
}
