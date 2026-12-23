import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";

/**
 * Caller-owned componentwise extrema of a polygon in its planar coordinate
 * frame.
 */
export namespace IAutoMoviePolygonBounds {
  /**
   * Caller-owned componentwise extrema of a polygon in its planar coordinate
   * frame.
   *
   * Returns componentwise extrema in polygon units as new caller-owned corners.
   * A meaningful box requires non-empty input. Empty input retains `Infinity`
   * minima and `-Infinity` maxima, and comparisons skip `NaN` coordinates; this
   * function does not validate either premise.
   */
  export interface IResult {
    /**
     * New componentwise lower corner in input planar units; Infinity components
     * for empty input.
     */
    min: IAutoMovieVector2;

    /**
     * New componentwise upper corner in input planar units; -Infinity
     * components for empty input.
     */
    max: IAutoMovieVector2;
  }
}
