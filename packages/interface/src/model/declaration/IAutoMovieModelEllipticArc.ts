import type { IAutoMovieProfilePoint } from "../../geometry/primitive/IAutoMovieProfilePoint";

/**
 * Points along a part of an ellipse, standing among the other points of an
 * outline: a rounded end, an oval opening.
 *
 * It gives `segments` points when it closes the ellipse, else one more, at equal
 * steps of the angle. In a `path` it lies in the plane of local X and Y.
 *
 * Follows `ellipse` of OpenJSCAD's `primitives/ellipse.js`.
 */
export interface IAutoMovieModelEllipticArc {
  /** The ellipse's centre, metres. */
  center: IAutoMovieProfilePoint;

  /** Semi-axes along X and Y, metres, both positive. */
  radii: IAutoMovieProfilePoint;

  /**
   * First angle, degrees counterclockwise from `+X` on the circle the ellipse is
   * stretched from.
   */
  from: number;

  /** Last angle, degrees, at most a turn away; below `from` it runs clockwise. */
  to: number;

  /**
   * Straight edges the arc is drawn with.
   *
   * @type uint32
   * @minimum 1
   */
  segments: number;
}
