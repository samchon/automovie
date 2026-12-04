import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPlayground,
} from "@automovie/interface";
import { HumanSwingPump } from "../../../carrier/internal/HumanSwingPump";
import {
  HUMAN_SURFACE_DATA_AT_END,
  HUMAN_SURFACE_DATA_YIELDS,
} from "./HumanSurfaceData";

/*
 * Pump a swing from its seat, leaning back on the forward swing and tucking
 * on the backward one.
 */
export const humanSurfaceSwingPump: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPlayground.ISwingPumpParams> =
  {
    name: "swingPump",
    interrupts: HUMAN_SURFACE_DATA_AT_END,
    yields: HUMAN_SURFACE_DATA_YIELDS,
    plan: HumanSwingPump,
  };
