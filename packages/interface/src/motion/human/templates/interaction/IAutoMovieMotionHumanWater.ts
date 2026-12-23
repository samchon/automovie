import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieResolvedBones } from "../../../../pose/IAutoMovieResolvedBones";
import type { IAutoMovieMotionHumanPhases } from "../../timing/IAutoMovieMotionHumanPhases";

/**
 * Still water under a horizontal plane.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanWater {
  /** The surface's height, world metres. */
  surface: number;

  /**
   * Positive density in kg/m³. Omit to use 1,000 kg/m³.
   *
   * @exclusiveMinimum 0
   */
  density?: number;

  /**
   * Blade area in square metres per foot. The blade lies along the sole.
   * Omit or set to zero for bare feet.
   */
  fins?: number;
}

/** Operation-local contracts supporting IAutoMovieMotionHumanWater. */
export namespace IAutoMovieMotionHumanWater {
  /**
   * A body that water carries and slows (`AutoMovieMotionHumanWater.immersed`).
   *
   * @template Instant The instants of the enclosing clock.
   */
  export interface IImmersed<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The water. */
    water: IAutoMovieMotionHumanWater;

    /** The water takes the body. */
    start: Instant;

    /** The interval ends. */
    end: Instant;

    /**
     * Head-first speed at `start`, m/s. The velocity of the motion beneath when
     * absent, or none for a body at rest.
     *
     * @minimum 0
     */
    speed?: number;

    /** Whether the body has stopped below the surface at `end`. */
    stop?: true;

    /** One stroke made from rest; the body holds its shape when absent. */
    stroke?: "breaststroke";
  }

  /** Prescribed bone motion for a stroke starting from rest. */
  export interface IStroke {
    /**
     * Positive duration in seconds.
     *
     * @exclusiveMinimum 0
     */
    duration: number;

    /** World horizontal unit heading. */
    direction: IAutoMovieVector3;

    /**
     * Resolved bones at local second `t` in `[0, duration]`. Hold the root in
     * place at its authored depth and stop the prescribed motion at both ends.
     */
    bonesAt: (t: number) => IAutoMovieResolvedBones;
  }

  /** The water's summed forces on a posed body. */
  export interface ISum {
    /** Buoyancy, world newtons. */
    buoyancy: IAutoMovieVector3;

    /** Drag, world newtons. */
    drag: IAutoMovieVector3;

    /** The submerged volume, m³. */
    submerged: number;

    /** The body's whole volume, m³. */
    volume: number;
  }
}
