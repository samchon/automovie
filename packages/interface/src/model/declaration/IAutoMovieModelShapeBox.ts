import type { IAutoMovieBoxShape } from "../IAutoMovieBoxShape";
import type { IAutoMovieModelEdge } from "./IAutoMovieModelEdge";

/** A box centred at the part's origin, with sharp edges or with rounded ones. */
export interface IAutoMovieModelShapeBox extends IAutoMovieBoxShape {
  /**
   * Rounds all twelve edges and the eight corners. The faces stay where they are, and the
   * box is one convex solid. Its radius is less than half of the least side. Absent, the
   * edges are sharp.
   */
  edge?: IAutoMovieModelEdge;
}
