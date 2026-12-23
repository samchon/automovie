import type { IAutoMovieOrientedPlane } from "../geometry/primitive/IAutoMovieOrientedPlane";
import type { IAutoMoviePatternPoint } from "./IAutoMoviePatternPoint";

/**
 * One flat panel of a host that folds or curves, and the strip of the face it
 * carries.
 *
 * A pattern is laid on one plane because a joint, a cut piece, and a take-off
 * are all measured on the surface rather than in the air above it. A wall that
 * turns a corner and a facade that curves are still one surface, and unrolling
 * them is what keeps them one: the face-local plane is the developed surface,
 * distance along U is distance along the building past the corner, and each
 * zone then says which flat panel of the real host its own strip went back
 * onto.
 *
 * {@link anchor} is the developed point {@link frame}'s origin sits at, so a zone
 * starting three metres along the developed face returns to the return wall's
 * own origin rather than three metres past it. Without it a fold would turn the
 * panel and still leave the pieces where the flat face had put them.
 *
 * A module is a rigid piece, so it belongs to exactly one panel. A piece
 * crossing a fold is authored as two zones meeting at that fold, which is what
 * the two pieces really are: the border cut already butts them on the surface,
 * and the neighbour scan already measures across it.
 *
 * An occurrence centre `c` of the facet's zone lands at `frame.origin +
 * frame.x·(c.u - anchor.u) + frame.y·(c.v - anchor.v)`. `patternInstanceTransforms`
 * throws when a facet names a zone the pattern does not declare or a zone
 * another facet already names, and accepts a declared zone that laid no piece;
 * zones without a facet stay on the call's main frame.
 */
export interface IAutoMoviePatternFacet {
  /** Zone whose pieces sit on this panel. */
  zone: string;

  /** Face-local metre point this panel's frame origin sits at. */
  anchor: IAutoMoviePatternPoint;

  /**
   * World placement of that point. The developed U runs along the plane's `x`
   * and V along its `y`, so instances face its `normal`.
   */
  frame: IAutoMovieOrientedPlane;
}
