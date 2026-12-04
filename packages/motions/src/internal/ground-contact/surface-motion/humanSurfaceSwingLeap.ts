import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPlayground,
} from "@automovie/interface";
import { HumanSwingLeap } from "../../../carrier/internal/HumanSwingLeap";
import {
  HUMAN_SURFACE_DATA_AT_END,
  HUMAN_SURFACE_DATA_YIELDS,
} from "./HumanSurfaceData";

/*
 * Leap off a moving swing seat on its velocity and land standing.
 */
export const humanSurfaceSwingLeap: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPlayground.ISwingLeapParams> =
  {
    name: "swingLeap",
    interrupts: HUMAN_SURFACE_DATA_AT_END,
    yields: HUMAN_SURFACE_DATA_YIELDS,
    plan: HumanSwingLeap,
  };
