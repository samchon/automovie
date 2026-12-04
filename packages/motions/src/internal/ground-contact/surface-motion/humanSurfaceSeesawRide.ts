import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPlayground,
} from "@automovie/interface";
import { HumanSeesawRide } from "../../../carrier/internal/HumanSeesawRide";
import {
  HUMAN_SURFACE_DATA_AT_END,
  HUMAN_SURFACE_DATA_YIELDS,
} from "./HumanSurfaceData";

/*
 * Ride a seesaw seat with the feet on the ground at the low end.
 */
export const humanSurfaceSeesawRide: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPlayground.ISeesawRideParams> =
  {
    name: "seesawRide",
    interrupts: HUMAN_SURFACE_DATA_AT_END,
    yields: HUMAN_SURFACE_DATA_YIELDS,
    plan: HumanSeesawRide,
  };
