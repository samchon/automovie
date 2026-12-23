import type { IAutoMoviePlanarPoint } from "../../architecture/IAutoMoviePlanarPoint";
import type { IAutoMovieVector3 } from "../primitive/IAutoMovieVector3";

/**
 * One closed ring of a footprint, with the plan projection and the signed area
 * the queries read.
 *
 * The planar copy is kept rather than derived per call: `spaceGround` is asked
 * per contact per frame, and mapping `(x, z)` to `(x, y)` inside that loop
 * would build one array per containment test.
 */
export interface IAutoMovieFootprintRing {
  /**
   * Borrowed authored world vertices; X and Z define the plan, while Y remains
   * available to consumers.
   */
  readonly points: readonly IAutoMovieVector3[];

  /** The same ring as `(x, y) = (x, z)`, for the planar predicates. */
  readonly plan: readonly IAutoMoviePlanarPoint[];

  /**
   * Twice the oriented shoelace area of the prepared plan, in square metres.
   * Valid simple rings use its magnitude; zero also occurs for cancelling
   * invalid rings.
   */
  readonly doubleArea: number;
}
