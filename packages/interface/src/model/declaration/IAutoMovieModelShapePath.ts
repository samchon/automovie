import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelBow } from "./IAutoMovieModelBow";
import type { IAutoMovieModelEllipticArc } from "./IAutoMovieModelEllipticArc";
import type { IAutoMovieModelPoint } from "./IAutoMovieModelPoint";
import type { IAutoMovieModelSurfaceEnds } from "./IAutoMovieModelSurfaceEnds";

/**
 * Bars from each point to the next, all round or all flat: a hoop, a bent handle, a
 * coiled rope, a strap over a shoulder. In point order, each solid bar gives
 * one cell and each hollow bar gives the sectors of its wall.
 *
 * Two flat bars are mitred where they meet and share their corners there. Where a bar is
 * too short for the mitre of its turn, both end square.
 */
export interface IAutoMovieModelShapePath {
  /** Discriminator. */
  type: "path";

  /** End an open path on named surfaces. Omit to keep both end points. */
  readonly surfaceEnds?: IAutoMovieModelSurfaceEnds;

  /**
   * Centreline radius in metres of tangent circular fillets at corners.
   * Each pair of adjacent fillets must fit its shared segment. Omit to
   * keep all corners sharp.
   *
   * @exclusiveMinimum 0
   */
  readonly bendRadius?: number;

  /**
   * Centre of each bar end, in metres. State at least two points for an
   * open path or three for a closed path. With `helix`, state the origin
   * of its axis and optionally the end of a straight continuation.
   *
   * @minItems 1
   */
  points: readonly (IAutoMovieModelPoint | IAutoMovieModelEllipticArc | IAutoMovieModelBow)[];

  /**
   * Draw a parabola between two fixed points of this open path. The points
   * stay in the path's own axes while the support turns under the pull of a
   * taut line. Omit for the stated sequence of bars.
   */
  fixedEnds?: IAutoMovieModelShapePath.IFixedEnds;

  /**
   * Wind a solid round bar about the local Y axis through the first point.
   * If a second point is present, a straight bar of full radius joins the
   * last winding to it. Both points must be positions or anchors. Omit
   * `closed`, `fixedEnds`, `section` and `inner`. The same `round` setting
   * applies to the winding and its continuation.
   */
  helix?: IAutoMovieModelShapePath.IHelix;

  /**
   * Radius of round bars in metres. State this or `section`.
   *
   * @exclusiveMinimum 0
   */
  radius?: number;

  /**
   * Inner radius in metres, less than `radius`. Only round bars with flat
   * ends can have a bore. Zero or absent leaves the bars solid.
   *
   * @minimum 0
   */
  inner?: number;

  /** Flat bars in place of round ones, such as a strap or a ribbon. */
  section?: IAutoMovieModelShapePath.ISection;

  /** Joins the last point to the first; open when absent. */
  closed?: boolean;

  /** Adds hemispherical ends to every round bar; flat when absent. */
  round?: boolean;
}

/** How bars follow a curve and how their sections lie. */
export namespace IAutoMovieModelShapePath {
  /**
   * Equally spaced angular stations at constant distance from the axis.
   * The first station lies at the height of the axis origin. The last
   * has advanced by exactly `turns` and `rise`, including a partial turn.
   */
  export interface IHelix {
    /** Initial angle in degrees from +X toward −Z about +Y. */
    readonly start: number;

    /** Nonzero signed number of turns. Positive follows the direction of increasing angle. */
    readonly turns: number;

    /**
     * Distance in metres from the axis to the centre of the bar at each
     * station. The path's own `radius` describes the bar's cross section.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /** Total displacement along +Y in metres, negative for a descent. */
    readonly rise: number;

    /**
     * Straight bars per full turn. Multiply by the absolute turn count
     * and round to the nearest integer, rounding halves up, with at least
     * one bar. A straight continuation adds one more.
     *
     * @type uint32
     * @minimum 1
     */
    readonly segmentsPerTurn: number;

    /**
     * Starting radius as a fraction of the full bar radius. The fraction
     * varies linearly to one over the winding. Each bar uses the fraction
     * at its far end. Absent, the radius is constant.
     *
     * @exclusiveMinimum 0
     */
    readonly taper?: number;
  }

  /**
   * A span pulled by a line from its tip to a sliding point. The first
   * point of the path is the pivot and the second is the tip. The curve
   * lies in the plane of the chord and the pull. Its tangent at the pivot
   * stays perpendicular to the pull in the support's axes.
   */
  export interface IFixedEnds {
    /** Sliding direction at rest, nonzero and independent of the chord. */
    readonly pull: IAutoMovieVector3;

    /**
     * Distance in metres from the pivot to the sliding axis, measured
     * perpendicular to the pull, away from the tip.
     *
     * @minimum 0
     */
    readonly offset: number;

    /**
     * Displacement along the pull, in metres from where the line stands
     * perpendicular to it. The line keeps its length as the chord turns.
     */
    readonly travel: number;

    /**
     * Number of straight bars between the two endpoints.
     *
     * @type uint32
     * @minimum 1
     */
    readonly segments: number;
  }

  /** The rectangle across a flat path. */
  export interface ISection {
    /**
     * The wider side of the rectangle, metres.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * Its other side, metres.
     *
     * @exclusiveMinimum 0
     */
    thickness: number;

    /**
     * The direction the width lies along, of any nonzero length, made square to every
     * bar. It is read in the axes of the points. No bar may run along it.
     */
    across: IAutoMovieVector3;
  }
}
