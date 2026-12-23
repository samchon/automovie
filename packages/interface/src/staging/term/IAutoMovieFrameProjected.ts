import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieFrameReference } from "./IAutoMovieFrameReference";

/**
 * The first point at which a line from a frame meets a surface.
 *
 * `+Y` is the surface normal there, and `+Z` is the source frame's `+Z` laid
 * onto the surface. A line that meets nothing is reported and never replaced
 * by a height.
 */
export interface IAutoMovieFrameProjected {
  /** The variant. */
  readonly type: "projected";

  /** Where the line starts. */
  readonly from: IAutoMovieFrameReference;

  /** Unit direction of the line in world axes. Absent, straight down. */
  readonly direction?: IAutoMovieVector3;

  /**
   * Bodies whose surfaces are met.
   *
   * @minItems 1
   */
  readonly onto: readonly string[];
}
