import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanForceExchangeStance } from "./IHumanForceExchangeStance";

/** A pulled body's answer, seconds since the answer's start. */
export interface IHumanForceExchangeAnswer {
  outcome: IAutoMovieMotionHumanForce.Outcome;
  onset: number;
  braced: number;
  broken: number;
  force: number;
  direction: IAutoMovieVector3;
  grip: number;
  span: number;
  stance: IHumanForceExchangeStance;

  /**
   * The body moved by the answer at a second since the answer's start: the
   * counter-lean or the draw, held at the break.
   */
  move(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture;

  /** The centre's speed along the pull at the break. */
  speed: number;
}
