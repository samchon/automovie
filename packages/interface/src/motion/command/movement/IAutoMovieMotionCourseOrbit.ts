import type { IAutoMovieMotionBodyState } from "./IAutoMovieMotionBodyState";

/** An unpowered coast about a central body at the world origin. */
export interface IAutoMovieMotionCourseOrbit {
  /** The orbit. */
  readonly type: "orbit";

  /** Where the coast is at `epoch`: its elements, or its position and velocity. */
  readonly entry: IAutoMovieMotionCourseOrbit.IElements | IAutoMovieMotionBodyState;

  /** The film second of the entry. */
  readonly epoch: number;

  /**
   * The central body's gravitational parameter, cubic metres per second squared.
   *
   * @exclusiveMinimum 0
   */
  readonly mu: number;
}

/** Elements of {@link IAutoMovieMotionCourseOrbit}. */
export namespace IAutoMovieMotionCourseOrbit {
  /** Classical orbital elements. */
  export interface IElements {
    /** The semi-major axis, metres; negative for a hyperbola. */
    readonly semiMajor: number;

    /** The eccentricity, 0 or more and not 1. */
    readonly eccentricity: number;

    /**
     * The inclination to the XZ plane, degrees.
     *
     * @minimum 0
     * @maximum 180
     */
    readonly inclination: number;

    /** The ascending node about +Y from +Z toward +X, degrees. */
    readonly node: number;

    /** The periapsis from the node, degrees. */
    readonly periapsis: number;

    /** The true anomaly at the epoch, degrees. */
    readonly anomaly: number;
  }
}
