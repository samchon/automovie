import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";

/**
 * Points along a part of an ellipse, standing among the other points of an
 * outline: a rounded end, an oval opening, a whole octagon.
 *
 * It gives `segments` points when it closes the ellipse, else one more, at equal
 * steps of the angle. In a `path` it lies in the plane of local X and Y.
 *
 * Follows `ellipse` of OpenJSCAD's `primitives/ellipse.js`, and `RegularPolygon`
 * of build123d's `objects_sketch.py` for `touch`.
 */
export interface IAutoMovieModelEllipticArc {
  /** The ellipse's centre, metres. */
  center: IAutoMovieVector2;

  /**
   * Semi-axes along X and Y, metres, both positive, or the one along X beside the
   * length once round the ellipse.
   */
  radii: IAutoMovieVector2 | IAutoMovieModelEllipticArc.IGirth;

  /**
   * First angle, degrees counterclockwise from `+X` on the circle the ellipse is
   * stretched from.
   */
  from: number;

  /** Last angle, degrees, at most a turn away; below `from` it runs clockwise. */
  to: number;

  /**
   * Straight edges the arc is drawn with. Absent, the fewest that stay within a
   * millimetre of it and turn at most 20 degrees from one to the next.
   *
   * @type uint32
   * @minimum 1
   */
  segments?: number;

  /**
   * What lies on the ellipse: the corners, or the middles of the edges, as a
   * regular polygon is measured across its flats; `vertex` when absent.
   */
  touch?: "vertex" | "face";
}
export namespace IAutoMovieModelEllipticArc {
  /** An ellipse by its width and its girth, as a necklace is measured. */
  export interface IGirth {
    /**
     * Semi-axis along X, metres.
     *
     * @exclusiveMinimum 0
     */
    x: number;

    /**
     * Length once round the whole ellipse, metres, which gives the semi-axis
     * along Y.
     *
     * @exclusiveMinimum 0
     */
    perimeter: number;
  }
}
