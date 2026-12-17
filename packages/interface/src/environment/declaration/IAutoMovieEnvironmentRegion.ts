import type { IAutoMovieEnvironmentArea } from "./IAutoMovieEnvironmentArea";
import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/** A part of the ground with its own face, such as a lawn or a yard. */
export interface IAutoMovieEnvironmentRegion extends IAutoMovieEnvironmentArea {
  /** Its face. */
  finish: IAutoMovieEnvironmentFinish;
}
