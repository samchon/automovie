import type { IAutoMovieVector3 } from "../primitive/IAutoMovieVector3";

/**
 * The path a sweep's sections travel along: a curve through points, such as the
 * centre line of a tube or the joint centres of a bone chain.
 *
 * The curve passes through every point and is parameterized by chord length, `u
 * = 0` at the first point and `u = 1` at the last, each point at its share of
 * the polygon's length. The curve is the centripetal Catmull-Rom spline through
 * the points, which has no cusp or loop within a segment, so a bone chain bends
 * smoothly through its joints and runs straight along its bones. Sections are
 * placed in rotation-minimizing frames transported from `normal` at the start,
 * so the path itself adds no twist. `tangents` can set the directions the path
 * leaves its first point and reaches its last, as a curve that must meet a
 * surface tangentially does. Where the path turns back on itself, its section stands
 * square at that point, and the point is told.
 */
export interface IAutoMovieSweepSpine {
  /**
   * Points the path passes through, in metres, at least two of them in different
   * places. One that falls on the point before it is told and counts once.
   *
   * @minItems 2
   */
  points: IAutoMovieVector3[];

  /**
   * Direction of the section plane's first axis at the start, in metres' frame;
   * its component along the path's first tangent is removed. One that leaves nothing
   * is told, and a direction across the tangent takes its place.
   */
  normal: IAutoMovieVector3;

  /**
   * Directions the path leaves its first point along and arrives at its last
   * point along; each replaces the spline's own end direction and keeps its
   * speed, so only the end segment's shape changes. Omitted, the spline's own.
   */
  tangents?: IAutoMovieSweepSpine.IEndpointTangents;

  /**
   * Round corners follow the curve through the points. Mitred corners join straight
   * lengths in the plane that halves the turn, as a handrail or a frame does, and leave
   * the end tangents without effect. Omission selects round.
   */
  corners?: "round" | "mitred";
}

/** Named inputs extending the authored spine. */
export namespace IAutoMovieSweepSpine {
  /** Optional directions at the first and last spine points. */
  export interface IEndpointTangents {
    /**
     * Direction at the first point. Omitted, the spline's own.
     */
    start?: IAutoMovieVector3;

    /**
     * Direction at the last point. Omitted, the spline's own.
     */
    end?: IAutoMovieVector3;
  }
}
