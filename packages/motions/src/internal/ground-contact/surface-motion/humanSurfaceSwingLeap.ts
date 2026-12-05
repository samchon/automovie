import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPlayground,
} from "@automovie/interface";
import { HumanSwingLeap } from "../../carrier-swing/HumanSwingLeap";
import { HUMAN_SURFACE_AT_END } from "./HUMAN_SURFACE_AT_END";
import { HUMAN_SURFACE_YIELDS } from "./HUMAN_SURFACE_YIELDS";

/**
 * Leap off a moving swing seat on its velocity and land standing.
 */
export const humanSurfaceSwingLeap: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPlayground.ISwingLeapParams> =
  {
    name: "swingLeap",
    interrupts: HUMAN_SURFACE_AT_END,
    yields: HUMAN_SURFACE_YIELDS,
    plan: HumanSwingLeap,
  };
