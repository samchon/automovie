import type {
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanRide,
  IAutoMovieMotionHumanRopeTraverseRope,
  IAutoMovieMotionHumanTravelCar,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanSit,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

/** Operations that produce their clock or its duration together with the base. */
export interface IFittedStepRequests {
  ropeTraverse: IAutoMovieMotionHumanRopeTraverseRope | IAutoMovieMotionHumanBase.IHookedTraverseContinuation;
  seatedRide: IAutoMovieMotionHumanRide.IParams;
  carEntry: IAutoMovieMotionHumanTravelCar.IParams;
  operate: IAutoMovieMotionHumanOperate.IParams;
  sit: IAutoMovieMotionHumanSit.IParams;
  seatTransition: IAutoMovieMotionHumanSit.IParams;
  crawl: IAutoMovieMotionHumanCrawl.IParams;
  walk: IAutoMovieMotionHumanWalkParams;
  dock: IAutoMovieMotionHumanStep.IDock<string>;
  approach: IAutoMovieMotionHumanApproach.IParams;
  locomote: IAutoMovieMotionHumanStep.IMeasureLocomote;
  support: IAutoMovieMotionHumanSupport.IParams;
}
