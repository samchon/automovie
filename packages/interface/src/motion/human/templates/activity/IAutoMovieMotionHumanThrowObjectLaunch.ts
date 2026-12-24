import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * A thrown object's flight as a catcher reads it.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanThrowObjectLaunch {
  /** A launch: where and when the object leaves the hand and at what velocity. */
  export interface ILaunch {
    /** The release point, world metres. */
    point: IAutoMovieVector3;

    /** The launch velocity, world metres per second. */
    velocity: IAutoMovieVector3;

    /** Seconds since the action's start of the release. */
    time: number;

    /** The target point the path passes through, world metres. */
    target: IAutoMovieVector3;
  }
}
