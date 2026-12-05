import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPlayground,
} from "@automovie/interface";
import { HumanSwingPump } from "../../carrier-swing/HumanSwingPump";
import { HUMAN_SURFACE_AT_END } from "./HUMAN_SURFACE_AT_END";
import { HUMAN_SURFACE_YIELDS } from "./HUMAN_SURFACE_YIELDS";

/**
 * Pump a swing from its seat, leaning back on the forward swing and tucking
 * on the backward one.
 */
export const humanSurfaceSwingPump: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPlayground.ISwingPumpParams> =
  {
    name: "swingPump",
    interrupts: HUMAN_SURFACE_AT_END,
    yields: HUMAN_SURFACE_YIELDS,
    plan: HumanSwingPump,
  };
