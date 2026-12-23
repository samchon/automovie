import type { IAutoMovieMotionMovementLeggedAct } from "./IAutoMovieMotionMovementLeggedAct";
import type { IAutoMovieMotionMovementLeggedPose } from "./IAutoMovieMotionMovementLeggedPose";
import type { IAutoMovieMotionMovementLeggedSpans } from "./IAutoMovieMotionMovementLeggedSpans";

/**
 * Acts an animal repeats by habit while it stands, each as often as it was
 * observed.
 *
 * Every act is drawn on its own from the seed. Acts that move the same links
 * follow one another, the animal standing between them. Others may overlap.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionMovementRecurring {
  /** Recurring acts. */
  readonly type: "recurring";

  /** The seed of every draw. */
  readonly seed: string;

  /** The film second the first act may start. */
  readonly start: number;

  /** The film second the last act has ended, after `start`. */
  readonly end: number;

  /** The acts; empty when only the chain moves it. */
  readonly acts: readonly IAutoMovieMotionMovementRecurring.IAct[];

  /**
   * States that follow one another by observed shares, the first one first. The
   * acts come while a state without forms lasts. None when absent.
   *
   * @minItems 2
   */
  readonly chain?: readonly IAutoMovieMotionMovementRecurring.IState[];
}

/** Parts of {@link IAutoMovieMotionMovementRecurring}. */
export namespace IAutoMovieMotionMovementRecurring {
  /** Each occurrence places a fresh copy of the complete local clock. */
  export type IForm =
    | IAutoMovieMotionMovementLeggedAct
    | IAutoMovieMotionMovementLeggedPose
    | IAutoMovieMotionMovementLeggedSpans;

  /** One act and how often it comes. */
  export interface IAct {
    /**
     * The act's forms, such as its left and its right, drawn equally often. Each
     * is on its own clock and moves to the second it is drawn at.
     *
     * @minItems 1
     */
    readonly forms: readonly IAutoMovieMotionMovementRecurring.IForm[];

    /** How often it comes. */
    readonly often: IRate | IShare;
  }

  /** One state of a chain. */
  export interface IState {
    /** Its name in the chain. */
    readonly id: string;

    /**
     * The movement's forms in it, drawn equally often and timed to the state's
     * length; empty while it only stands.
     */
    readonly forms: readonly IAutoMovieMotionMovementRecurring.IForm[];

    /**
     * The share of seconds in it that it goes on into the next second.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    readonly stays: number;

    /**
     * How often each other state comes next, weighed against one another.
     */
    readonly next: Readonly<Record<string, number>>;
  }

  /** So many times a minute. */
  export interface IRate {
    /** Counted times. */
    readonly type: "rate";

    /**
     * Times a minute.
     *
     * @exclusiveMinimum 0
     */
    readonly rate: number;
  }

  /** So much of the time. */
  export interface IShare {
    /** Time spent. */
    readonly type: "share";

    /**
     * The share of the window spent in the act, all its forms together.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    readonly share: number;
  }
}
