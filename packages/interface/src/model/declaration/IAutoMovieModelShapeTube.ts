/**
 * A hollow or solid round wall about local Y: a ring, a tyre, a cup, a barrel or
 * a bell.
 *
 * Each sector between two neighbouring stations is one convex cell, in order of
 * stations and then of angle from `+X` toward `+Z`. An inner radius of zero
 * closes the wall to the axis, as a cup's floor does. Without any `inner` round
 * the whole circle, the solid between two neighbouring stations is one cell.
 */
export interface IAutoMovieModelShapeTube {
  /** Discriminator. */
  type: "tube";

  /**
   * Wall sections from low to high.
   *
   * @minItems 2
   */
  stations: readonly IAutoMovieModelShapeTube.IStation[];

  /**
   * Flat sectors around the axis, over `arc`. Absent, the fewest that stay within a
   * millimetre of the widest station and turn at most 20 degrees from one to the
   * next.
   *
   * @type uint32
   * @minimum 3
   */
  segments?: number;

  /** Part of the circle the wall covers; the whole circle from `+X` when absent. */
  arc?: IAutoMovieModelShapeTube.IArc;

  /**
   * Where the flat sectors take the stated radii. `vertex` puts their corners on
   * them, `face` the middles of their outer faces; `vertex` when absent.
   */
  radii?: "vertex" | "face";
}

/** Sections and extent of a round wall. */
export namespace IAutoMovieModelShapeTube {
  /** The wall at one height. */
  export interface IStation {
    /** Height along local Y, metres. */
    y: number;

    /**
     * Outer radius, metres.
     *
     * @minimum 0
     */
    outer: number;

    /**
     * Inner radius, metres; zero when absent.
     *
     * @minimum 0
     */
    inner?: number;

    /**
     * Join this station to the next higher one along an elliptical
     * meridian. Omit on the last station. Without an ellipse, both
     * radii vary linearly with height up to the next station.
     *
     * The intermediate stations are formed before rounding outer edges.
     */
    ellipse?: IEllipse;

    /**
     * Rounds the outer edge of the wall at this station; sharp when absent.
     *
     * The arc touches both faces that meet at the edge. At the first and last
     * station one of them is the wall's flat end. The inner wall keeps its
     * shape.
     */
    round?: IRound;
  }

  /**
   * Equal angular steps between two stations, shared by both wall faces.
   * Measure the fraction `t` of the span from `widest` toward the other end.
   * For span `A`, the fraction of the height change is `sin(tA) / sin(A)`.
   * The fraction of each radius change is `(sin(tA/2) / sin(A/2))²`.
   * At zero degrees these fractions are `t` and `t²`, respectively.
   * Both endpoints keep their stated heights and radii.
   */
  export interface IEllipse {
    /**
     * Angular span in the plane through the axis, in degrees.
     *
     * @minimum 0
     * @maximum 90
     */
    readonly degrees: number;

    /**
     * End at angle zero, where the meridian is tangent to the axis
     * direction. `start` is the lower station and `finish` the higher.
     */
    readonly widest: "start" | "finish";

    /**
     * Number of equal steps. One joins the endpoints directly.
     *
     * @type uint32
     * @minimum 1
     */
    readonly intervals: number;
  }

  /** A circular arc that takes the place of an outer edge. */
  export interface IRound {
    /**
     * Radius of the arc, metres. It must fit on both faces beside the edge,
     * together with the arcs at their other ends.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * Flat rows along the arc; chosen as the tube's own `segments` are when absent.
     *
     * @type uint32
     * @minimum 1
     */
    segments?: number;
  }

  /** An angular interval from `+X` toward `+Z`. */
  export interface IArc {
    /** First angle, degrees. */
    from: number;

    /** Last angle, degrees, greater than `from`; 360 more closes the circle. */
    to: number;
  }
}
