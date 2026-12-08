import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKneel,
} from "@automovie/interface";

import type { IKneelPhase } from "./IKneelPhase";

/*
 * What a kneel's hands read and what they are.
 */
/**
 * What a kneel plan lays its hands from.
 */
export interface IKneelHandScope {
  /**
   * The action's context.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams>;

  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The travel clock.
   */
  clock: IAutoMovieMotionClock;

  /**
   * The phases.
   */
  phases: IKneelPhase[];

  /**
   * The first phase after the settled hold, if the kneel rises.
   */
  next: IKneelPhase | undefined;

  /**
   * The travel seconds.
   */
  duration: number;
}
