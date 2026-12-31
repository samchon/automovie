import type { IAutoMovieQuaternion } from "../primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../primitive/IAutoMovieVector3";
import type { IAutoMovieSweepSection } from "./IAutoMovieSweepSection";
import type { IAutoMovieSweepSpine } from "./IAutoMovieSweepSpine";

/**
 * Closed sections carried along a spine in model metres.
 *
 * The stations state the section, which runs from one to the next, and the scale
 * applies last. Sections are paired by the parameter of their curves, so an outline may
 * be concave and have holes, and a corner of a polygon runs to the same corner of the
 * next one.
 */
export interface IAutoMovieSweep {
  /** Path and first direction of the section plane. */
  spine: IAutoMovieSweepSpine;

  /**
   * Base frame for the section planes before station rotations.
   *
   * By default the axes follow the spine without adding twist. With
   * `"fixed"`, the origin still follows the spine but the axes keep their
   * initial directions. Station rotations apply in either mode.
   *
   * With `"fixed"` or any station rotation, each step between two drawn rings must
   * advance along the plane normal, X cross Y, of at least one of them. Otherwise the
   * walls are flat or face inwards. The sweep mesh is then returned with an error that
   * names the first such place on the spine, and a model form with that sweep returns no
   * drawing. Only the drawn rings are compared, not the spine between them.
   */
  orientation?: "transported" | "fixed";

  /**
   * Sections in strictly increasing order of `at`.
   *
   * Beyond the first and last stations, keep the nearest station's section
   * and its rotation relative to the base frame.
   *
   * @minItems 1
   */
  stations: IAutoMovieSweep.IStation[];

  /**
   * Positive size of the section along the spine, without unit. The knots increase
   * from 0 to 1. Omission gives unit scale.
   *
   * @minItems 2
   */
  scale?: IAutoMovieSweep.IKnot[];

  /**
   * How the section and the scale run between their stations and knots. Straight walls
   * bend there. Smooth ones pass them without a bend, and nothing leaves the range of the
   * two neighbours. Omission selects straight.
   */
  walls?: "straight" | "smooth";

  /** The only pairing of sections. It may be left out. */
  correspondence?: "parameter";
}

/** Station and knot records of a sweep. */
export namespace IAutoMovieSweep {
  /** One cross-section at a share of the spine. */
  export interface IStation {
    /**
     * Share of the spine's length by its chords.
     *
     * @minimum 0
     * @maximum 1
     */
    at: number;

    /** Outer boundary in metres from the spine point. */
    section: IAutoMovieSweepSection;

    /**
     * Openings inside the outer boundary and apart from each other, in one order at every
     * station.
     */
    holes?: IAutoMovieSweepSection[];

    /**
     * Orientation of this section plane in the model frame.
     *
     * Give a unit quaternion or the section's X and Y directions in order.
     * The directions must be nonzero and noncollinear. Normalize X, remove
     * the component of Y along X and normalize the remainder. X cross Y
     * gives the plane normal.
     *
     * Express each station's rotation relative to its base frame. Omission
     * leaves the frame unchanged and gives an identity offset.
     *
     * Between adjacent stations, negate the second offset quaternion only
     * if the dot product is negative. Blend the components linearly by the
     * fraction of the interval between the two `at` values, then normalize.
     * Apply the result in the base frame at the requested point. Equal
     * increments of `at` can produce different angles of rotation.
     */
    rotation?:
      | IAutoMovieQuaternion
      | { axes: readonly [x: IAutoMovieVector3, y: IAutoMovieVector3] };
  }

  /** A positive value at a share of the spine. */
  export interface IKnot {
    /**
     * Share of the spine's length by its chords.
     *
     * @minimum 0
     * @maximum 1
     */
    at: number;

    /** @exclusiveMinimum 0 */
    value: number;
  }
}
