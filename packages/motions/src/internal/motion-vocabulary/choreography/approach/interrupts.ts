import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";
import { walkCuts } from "../../../locomotion/walkCuts";

export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
  walkCuts;
