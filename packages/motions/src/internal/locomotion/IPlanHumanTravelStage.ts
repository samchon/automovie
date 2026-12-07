import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

export interface IPlanHumanTravelStage {
  start: number;
  end: number;
  plan: Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture">;
  held?: IAutoMovieMotionHumanPosture;
}
