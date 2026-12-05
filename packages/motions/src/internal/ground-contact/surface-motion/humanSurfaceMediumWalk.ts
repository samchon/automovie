import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanMedium,
} from "@automovie/interface";
import { HumanMediumWalk } from "../../medium-gait/HumanMediumWalk";
import { HUMAN_SURFACE_AT_END } from "./HUMAN_SURFACE_AT_END";
import { HUMAN_SURFACE_YIELDS } from "./HUMAN_SURFACE_YIELDS";

/**
 * Walk through water, snow, sand or mud, or into a steady wind.
 */
export const humanSurfaceMediumWalk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanMedium.IWalkParams> =
  {
    name: "mediumWalk",
    interrupts: HUMAN_SURFACE_AT_END,
    yields: HUMAN_SURFACE_YIELDS,
    plan: HumanMediumWalk,
  };
