import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * Rotors along the body's +Y whose thrust carries the root's course.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionTravelRotors {
  /** The lifting rotors. */
  readonly type: "rotors";

  /**
   * The body's mass, kilograms.
   *
   * @exclusiveMinimum 0
   */
  readonly mass: number;

  /** Its principal moments of inertia, kilogram square metres, positive. */
  readonly inertia: IAutoMovieVector3;

  /** The rotors, each with the blade link it turns. */
  readonly rotors: readonly IAutoMovieMotionTravelRotors.IRotor[];
}

/** Rotors of {@link IAutoMovieMotionTravelRotors}. */
export namespace IAutoMovieMotionTravelRotors {
  /** One rotor and the continuous joint that shows its blades. */
  export interface IRotor {
    /** The blade link, turning about the body's +Y. */
    readonly link: string;

    /** Metres from the centre of mass in the craft's frame. */
    readonly position: IAutoMovieVector3;

    /** The way it turns viewed from body +Y. */
    readonly spin: "clockwise" | "counterclockwise";

    /**
     * Thrust over speed squared, newton second squared.
     *
     * @exclusiveMinimum 0
     */
    readonly thrust: number;

    /**
     * Drag moment over speed squared, newton metre second squared.
     *
     * @exclusiveMinimum 0
     */
    readonly moment: number;

    /**
     * Greatest speed, radians per second.
     *
     * @exclusiveMinimum 0
     */
    readonly speed: number;
  }
}
