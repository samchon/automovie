import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanForceSite } from "./AutoMovieHumanForceSite";
import type { IAutoMovieMotionHumanImpulse } from "./IAutoMovieMotionHumanImpulse";
import type { IAutoMovieMotionHumanSustainedForce } from "./IAutoMovieMotionHumanSustainedForce";

/**
 * A force input acting on a performer: an instantaneous impulse or a sustained
 * force over film time. The discriminated records preserve their different
 * physical units and clocks.
 */
export type IAutoMovieMotionHumanForce =
  | IAutoMovieMotionHumanImpulse
  | IAutoMovieMotionHumanSustainedForce;

/** Operation-local contracts supporting IAutoMovieMotionHumanForce. */
export namespace IAutoMovieMotionHumanForce {
  /**
   * A force as authored, whose site and sustained value may still use their
   * untagged forms; preparation tags both.
   */
  export type Input = IImpulseInput | ISustainedInput;

  /** An impulse as authored, its site in any accepted form. */
  export interface IImpulseInput extends Omit<
    IAutoMovieMotionHumanImpulse,
    "at"
  > {
    /** Where the impulse acts; an untagged site is tagged in preparation. */
    at: AutoMovieHumanForceSite.Input;
  }

  /** A sustained force as authored, its site and value in any accepted form. */
  export interface ISustainedInput extends Omit<
    IAutoMovieMotionHumanSustainedForce,
    "at" | "force"
  > {
    /** Where the force acts; an untagged site is tagged in preparation. */
    at: AutoMovieHumanForceSite.Input;

    /** The force value over film time, tagged during preparation. */
    force: IAutoMovieMotionHumanSustainedForce.ValueInput;
  }

  /** The receiver of a hit: its mass and its velocity at the struck point. */
  export interface IReceiver {
    /** Kilograms. */
    mass: number;

    /** World metres per second at the struck point. */
    velocity: IAutoMovieVector3;
  }
}
