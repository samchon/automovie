import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * One release of a stationary, straight service queue.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanQueueAdvance {
  /**
   * The track, event and optional zero-based occurrence of the absolute film
   * cue that releases the head.
   */
  on: IAutoMovieMotionHumanQueueAdvance.IOn;

  /**
   * A floor mark ahead of the head at which that performer finishes walking, in
   * world metres.
   */
  exit: IAutoMovieVector3;

  /**
   * Seconds each follower waits after the walk immediately ahead ends. Finite
   * and nonnegative, default 0.
   *
   * @minimum 0
   */
  delay?: number;
}

/** Named shapes of `IAutoMovieMotionHumanQueueAdvance`. */
export namespace IAutoMovieMotionHumanQueueAdvance {
  /** The `on` of `IAutoMovieMotionHumanQueueAdvance`. */
  export interface IOn {
    /** Name of the cue track whose event releases the head. */
    of: string;

    /** Name of the releasing event on that track. */
    event: string;

    /** Zero-based occurrence of a repeated event; defaults to 0. */
    index?: number;
  }
}
