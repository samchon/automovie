import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanSurface,
} from "@automovie/interface";
import { HumanSurfaceBoard } from "../../../carrier/internal/HumanSurfaceBoard";
import { prepareSwungArms } from "../../../carrier/internal/prepareSwungArms";
import {
  HUMAN_SURFACE_DATA_AT_END,
  HUMAN_SURFACE_DATA_YIELDS,
} from "./HumanSurfaceData";

/*
 * Carry the acquired stance on a moving deck.
 */
export const humanSurfaceBoardRide: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSurface.IBoardRideParams> =
  {
    name: "boardRide",
    interrupts: HUMAN_SURFACE_DATA_AT_END,
    yields: HUMAN_SURFACE_DATA_YIELDS,
    plan: (context: Parameters<typeof HumanSurfaceBoard>[0]) =>
      prepareSwungArms(HumanSurfaceBoard(context), context.body),
  };
