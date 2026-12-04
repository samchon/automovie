import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanMedium,
} from "@automovie/interface";
import { HumanMediumWalk } from "../../../carrier/internal/HumanMediumWalk";
import {
  HUMAN_SURFACE_DATA_AT_END,
  HUMAN_SURFACE_DATA_YIELDS,
} from "./HumanSurfaceData";

/*
 * Walk through water, snow, sand or mud, or into a steady wind.
 */
export const humanSurfaceMediumWalk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanMedium.IWalkParams> =
  {
    name: "mediumWalk",
    interrupts: HUMAN_SURFACE_DATA_AT_END,
    yields: HUMAN_SURFACE_DATA_YIELDS,
    plan: HumanMediumWalk,
  };
