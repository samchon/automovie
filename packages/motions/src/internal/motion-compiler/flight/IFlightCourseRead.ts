import type { IAutoMovieVector3 } from "@automovie/interface";

/** A course's read geometry and nominal no-push launch. */
export interface IFlightCourseRead {
  /** Standard gravity, m/s². */
  readonly gravity: number;

  /** The flying point at the action's start, world metres. */
  readonly from: IAutoMovieVector3;

  /** The point flown to, world metres. */
  readonly to: IAutoMovieVector3;

  /** The arrival height less the start height, metres. */
  readonly rise: number;

  /** The level displacement from start to end, metres. */
  readonly level: IAutoMovieVector3;

  /** The level distance from start to end, metres. */
  readonly travel: number;

  /** The entered world velocity, m/s. */
  readonly entered: IAutoMovieVector3;

  /** Whether the course keeps the entered level velocity. */
  readonly travelEntered: boolean;

  /** The nominal vertical launch speed, m/s. */
  readonly w: number;

  /** The nominal no-push flight seconds. */
  readonly seconds: number;

  /** The declared apex above the start, metres; absent for a timed course. */
  readonly apexHeight?: number;

  /** The declared flight seconds; absent for an apex course. */
  readonly duration?: number;
}
