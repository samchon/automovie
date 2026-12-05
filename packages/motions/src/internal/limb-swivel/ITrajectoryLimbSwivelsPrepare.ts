import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { ITrajectoryLimbSwivelsSpan } from "./ITrajectoryLimbSwivelsSpan";

/**
 * What a swivel trajectory is fitted from.
 */
export interface ITrajectoryLimbSwivelsPrepare {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The plan's posture, with its goals, at a second since the plan's start.
   */
  posture(t: number): IAutoMovieMotionHumanPosture;

  /**
   * The limbs whose swivels are traced.
   */
  limbs: readonly AutoMovieHumanLimb[];

  /**
   * The seconds since the plan's start the trajectory covers.
   */
  span: ITrajectoryLimbSwivelsSpan;

  /**
   * Seconds inside the span the trajectory keeps a knot at (the plan's events);
   * none when absent.
   */
  instants?: readonly number[];

  /**
   * Each limb's swivel and branch as the span is entered (the arm a display
   * showed at the cut into the plan), at which the first knot is placed; the
   * first knot is cold when absent.
   */
  entry?: Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>>;
}
