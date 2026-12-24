import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieFrameReference } from "./IAutoMovieFrameReference";

/**
 * The first point at which a line from a frame meets a surface.
 *
 * `+Y` is the surface normal there, and `+Z` is the source frame's `+Z` laid
 * onto the surface, or its `+Y` where `+Z` stands on it. A line that meets
 * nothing is reported and never replaced by a height: the frame stays the one
 * from which the line starts.
 *
 * A start that has sunk into a surface by no more than 0.02 m along the line, as
 * bodies in contact do, stands on it.
 */
export interface IAutoMovieFrameProjected {
  /** The variant. */
  readonly type: "projected";

  /** Where the line starts. */
  readonly from: IAutoMovieFrameReference;

  /** Unit direction of the line in world axes. Absent, straight down. */
  readonly direction?: IAutoMovieVector3;

  /**
   * Bodies whose surfaces are met. They are the solids of their links. A ground is
   * met on its face and not on its rim, and a loose part is passed by.
   *
   * @minItems 1
   */
  readonly onto: readonly string[];
}
