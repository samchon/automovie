import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * A course in world coordinates or a rail in its owning part's frame.
 *
 * The compiler measures arc distance in metres independently of the spline
 * parameter and transports the starting frame along the tangent.
 *
 * @see three.js 7817146 src/extras/curves/CatmullRomCurve3.js:145–241
 * @see TinySpline bb3b02cd src/tinyspline.c:1537–1653
 */
export interface IAutoMovieMotionSpatialPath {
  /**
   * Metres, at least two different places. A point that is stated twice in a row
   * adds no way. The path may turn back on itself, and keeps its upper side there.
   *
   * @minItems 2
   */
  readonly points: readonly IAutoMovieVector3[];

  /** Centripetal Catmull–Rom when smooth or omitted, line segments otherwise. */
  readonly join?: "smooth" | "straight";

  /** Whether the last point joins the first; false when absent. */
  readonly closed?: boolean;

  /**
   * Initial +Y guide in the point frame, which must span a plane with the first
   * tangent. Defaults to +Y, and to +X or +Z for a path that starts within about
   * 26 degrees of the vertical. Declare it where the roll at the start matters.
   */
  readonly up?: IAutoMovieVector3;

  /** One right-handed turn in degrees per point about forward +Z. Omit for no cant. */
  readonly tilt?: readonly number[];

  /**
   * Farthest the chords that measure the path may stand from it, metres. Omitted,
   * a millimetre.
   *
   * @exclusiveMinimum 0
   */
  readonly deviation?: number;
}
