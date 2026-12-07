import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { Feet } from "./Feet";

export interface IWorkingFeet {
  feet: Feet;
  entry: IAutoMovieMotionHumanPosture;
  prefix: IAutoMovieMotionHumanActionPlan;
}
