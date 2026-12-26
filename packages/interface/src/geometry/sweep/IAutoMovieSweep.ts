import type { IAutoMovieQuaternion } from "../primitive/IAutoMovieQuaternion";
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
   * Transported planes stand square to the spine and add no twist. Fixed planes keep
   * the axes of the start. Omission selects transported.
   */
  orientation?: "transported" | "fixed";

  /**
   * Sections in increasing order, at least one. The first and the last one hold to
   * the ends of the spine.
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
     * Turn that takes the model's axes to those of this section plane. Between two
     * stations the plane turns evenly from one to the other. A station without a turn
     * keeps the plane of the spine.
     */
    rotation?: IAutoMovieQuaternion;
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
