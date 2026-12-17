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
   * Flat sectors around the axis, over `arc`.
   *
   * @type uint32
   * @minimum 3
   */
  segments: number;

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
  }

  /** An angular interval from `+X` toward `+Z`. */
  export interface IArc {
    /** First angle, degrees. */
    from: number;

    /** Last angle, degrees, greater than `from`; 360 more closes the circle. */
    to: number;
  }
}
