import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import type { IHandPhrase } from "../gesture/IHandPhrase";
import type { besides } from "../gesture/besides";
import type { handDigits } from "../hand/handDigits";

/**
 * How a body carries itself through another movement: its bearing, its face, where
 * its hands rest and what it does now and then on the way.
 */
export interface ICarriage extends besides.IBody {
  /**
   * Where each hand rests; a hand left out swings or hangs free.
   *
   * @maxItems 2
   */
  readonly hands?: readonly ICarriage.Hand[];

  /** What the digits of a hand that swings or hangs free show; relaxed when absent. */
  readonly digits?: Readonly<Partial<Record<AutoMovieHumanSide, handDigits.Fingers>>>;

  /** Movements that come and go evenly through the carriage; none when absent. */
  readonly swings?: readonly ICarriage.ISwing[];

  /** What happens once on the way, in order; nothing when absent. */
  readonly moments?: readonly ICarriage.IMoment[];

  /**
   * Seconds from the entered posture into the carriage.
   *
   * @exclusiveMinimum 0
   */
  readonly settle: number;

  /**
   * Seconds from the carriage back to the entered posture. With `settle` and every
   * moment it fits into the movement carried through, which is refused otherwise.
   * An action that cuts a walk short leaves the carriage over as many.
   *
   * @exclusiveMinimum 0
   */
  readonly release: number;
}

/** The parts of an {@link ICarriage}. */
export namespace ICarriage {
  /** A hand at rest on a place or in the air. */
  export type Hand = Pick<IHandPhrase.IHand, "side" | "surface" | "at" | "touch" | "fingers">;

  /** A hand that does something for a moment, and the far end of its strokes. */
  export type Busy = Hand & Pick<IHandPhrase.IHand, "to" | "touchTo">;

  /** Angles that come and go. */
  export interface ISwing {
    /** Clinical degrees added at each joint at the far end of a swing. */
    readonly angles: IAutoMovieMotionHumanPose.Angles;

    /** The number of swings, and whether each also passes to the other side. */
    readonly repeat: IAutoMovieMotionHumanPose.IRepeat;
  }

  /** A glance, a sigh or a touch in passing. */
  export interface IMoment extends besides.IBody {
    /**
     * The instant it sets in, unlike that of any other moment. It is there at
     * `<name>Held`, starts to go at `<name>Leave` and is over at `<name>End`.
     */
    readonly name: string;

    /**
     * How long after the carriage is reached, or after the moment before is over,
     * more than 0 seconds.
     */
    readonly after: IAutoMovieMotionHumanPhases.Length;

    /**
     * Seconds to come.
     *
     * @exclusiveMinimum 0
     */
    readonly rise: number;

    /** How long it stays, more than 0 seconds. */
    readonly hold: IAutoMovieMotionHumanPhases.Length;

    /**
     * Seconds to go.
     *
     * @exclusiveMinimum 0
     */
    readonly fall: number;

    /**
     * What a hand does meanwhile, before it goes back to where the carriage keeps it.
     *
     * @maxItems 2
     */
    readonly hands?: readonly Busy[];

    /**
     * How many strokes the hands with a far end make while the moment stays, such as
     * a rub along an arm; none when absent.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly strokes?: number;

    /** Movements that come and go while the moment stays, such as taps; none when absent. */
    readonly swings?: readonly ISwing[];
  }
}
