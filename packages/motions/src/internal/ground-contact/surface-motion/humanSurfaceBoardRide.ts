import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanSurface,
} from "@automovie/interface";

import { prepareSwungArms } from "../../carrier-support/prepareSwungArms";
import { prepareSurfaceBoardRide } from "../../surface-board/prepareSurfaceBoardRide";
import { HUMAN_SURFACE_AT_END } from "./HUMAN_SURFACE_AT_END";
import { HUMAN_SURFACE_YIELDS } from "./HUMAN_SURFACE_YIELDS";

/**
 * Carry the acquired stance on a moving deck.
 */
export const humanSurfaceBoardRide: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSurface.IBoardRideParams> =
  {
    name: "boardRide",
    interrupts: HUMAN_SURFACE_AT_END,
    yields: HUMAN_SURFACE_YIELDS,
    plan: (context: Parameters<typeof prepareSurfaceBoardRide>[0]) =>
      prepareSwungArms(prepareSurfaceBoardRide(context), context.body),
  };
