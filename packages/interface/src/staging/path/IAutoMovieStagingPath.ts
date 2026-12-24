import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";
import type { IAutoMovieStagingPace } from "../term/IAutoMovieStagingPace";
import type { IAutoMovieStagingTolerance } from "../term/IAutoMovieStagingTolerance";
import type { IAutoMovieStagingCourse } from "./IAutoMovieStagingCourse";

/**
 * A way that a frame or a coordinate follows.
 *
 * It starts from the place and speed that are there. Curvature, heading and
 * bank stay continuous while the body moves, unless the course itself has a
 * corner, where the pace comes to rest.
 */
export interface IAutoMovieStagingPath
  extends IAutoMovieCompilerNode, IAutoMovieStagingStatement.IWish {
  /** The variant. */
  readonly type: "path";

  /** When it is followed. */
  readonly during: IAutoMovieStagingInterval;

  /** What follows which way. */
  readonly course: IAutoMovieStagingCourse;

  /** How time runs along it. */
  readonly pace: IAutoMovieStagingPace;

  /** Its own tolerance. An absent member is the staging's. */
  readonly tolerance?: IAutoMovieStagingTolerance;
}
