import type { IAutoMovieModelEllipticArc } from "../../model/declaration/IAutoMovieModelEllipticArc";
import type { IAutoMovieVector3 } from "../primitive/IAutoMovieVector3";

/**
 * The path a sweep's sections travel along: a curve through points, such as the
 * centre line of a tube or the joint centres of a bone chain.
 *
 * The curve passes through every point and is parameterized by chord length, `u
 * = 0` at the first point and `u = 1` at the last, each point at its share of
 * the polygon's length. The curve is the centripetal Catmull-Rom spline through
 * the points, which has no cusp or loop within a segment, so a bone chain bends
 * smoothly through its joints and runs straight along its bones. By default
 * the section's base frame is transported from `normal` at the start without
 * adding twist. A sweep can keep the initial axes fixed or rotate sections
 * relative to either base frame. `tangents` can set the directions the path
 * leaves its first point and reaches its last, as a curve that must meet a
 * surface tangentially does. Where the path turns back on itself, its section stands
 * square at that point, and the point is told.
 */
export interface IAutoMovieSweepSpine {
  /**
   * Spine points in metres, given directly or sampled from elliptic arcs.
   *
   * Each arc lies in the local XY plane at Z = 0. Expand the arcs in order
   * before measuring chord lengths. One arc can supply the entire spine.
   * At least two distinct points must remain. Consecutive coincident
   * points count once and produce a finding.
   *
   * @minItems 1
   */
  points: (IAutoMovieVector3 | IAutoMovieModelEllipticArc)[];

  /**
   * Direction of the base frame's first axis at the start, in model coordinates.
   * Its component along the path's first tangent is removed. One that leaves nothing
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
   * lengths in the plane that halves the turn, as a handrail or a frame does. Where the
   * sweep keeps its orientation fixed, they join in the section's own plane at the
   * corner instead, because the same section runs through both lengths. Mitred corners
   * leave the end tangents without effect. Omission selects round.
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
