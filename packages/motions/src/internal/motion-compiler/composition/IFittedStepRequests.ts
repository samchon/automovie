import type {
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanSwim,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanCrabWalk,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSwimImmersed,
  IAutoMovieMotionHumanLogRoll,
  IAutoMovieMotionHumanGymnastics,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanRide,
  IAutoMovieMotionHumanRopeClimb,
  IAutoMovieMotionHumanRopeDescend,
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
  fall: {
    props: IAutoMovieMotionHumanFlight.IMeasureFall;
    canopy: IAutoMovieMotionHumanFlight.ICanopy;
    keys?: IAutoMovieMotionHumanFlight.IFall<"start" | "deploy" | "full" | "end">["keys"];
    entry: { readonly warnings?: readonly IAutoMovieMotionError[] };
  };
  stanceDuration: { props: IAutoMovieMotionHumanBase.ISupportStances; decisive: string };
  getUp: IAutoMovieMotionHumanBase.IGetUp<string>;
  drivenRide: { context: IAutoMovieMotionHumanActionContext; props: IAutoMovieMotionHumanRide.IParams; phases: IAutoMovieMotionHumanPhases<string>; driven: IAutoMovieMotionHumanPreparedPart; decisive: string };
  catch: ({ type: "paired"; props: IAutoMovieMotionHumanIntercept.IPaired } | { type: "single"; props: IAutoMovieMotionHumanIntercept.ISingle }) & { interrupts: IAutoMovieMotionHumanPreparedCuts; accepts: IAutoMovieMotionHumanPreparedCuts };
  surfaceSwim: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwim.IParams>;
  kneelTransition: IAutoMovieMotionHumanKneel.IParams;
  typing: IAutoMovieMotionHumanHand.IPrepareTyping;
  crabWalk: { props: IAutoMovieMotionHumanCrabWalk.IParams; timing: IAutoMovieMotionHumanBase.ICrabWalkTiming };
  immersed: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwimImmersed>;
  logRoll: IAutoMovieMotionHumanLogRoll;
  barSwing: { props: IAutoMovieMotionHumanGymnastics.IBarSwing; draw: number };
  ropeTraverse: IAutoMovieMotionHumanRopeTraverseRope | IAutoMovieMotionHumanBase.IHookedTraverseContinuation;
  ropeUpright: IAutoMovieMotionHumanRopeClimb | IAutoMovieMotionHumanRopeDescend;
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
