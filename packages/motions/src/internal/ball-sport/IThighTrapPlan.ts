import type {
  IAutoMovieMotionHumanPartCustodyStrike,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

/** The authored support and thigh contact that share a reception clock. */
export interface IThighTrapPlan {
  phases: IAutoMovieMotionHumanPhases<string>;
  support: IAutoMovieMotionHumanPartSupport<string>["props"];
  strike: IAutoMovieMotionHumanPartCustodyStrike<string>["props"] & { time: "trap" };
}
