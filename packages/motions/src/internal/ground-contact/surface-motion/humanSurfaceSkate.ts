import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanSurface,
} from "@automovie/interface";
import { prepareHumanIceSkate } from "../../surface-glide/prepareHumanIceSkate";
import { prepareSwungArms } from "../../carrier-support/prepareSwungArms";
import { HUMAN_SURFACE_AT_END } from "./HUMAN_SURFACE_AT_END";
import { HUMAN_SURFACE_YIELDS } from "./HUMAN_SURFACE_YIELDS";

/*
 * Surface travel under the performer. The ice and snow laws own their paths. A
 * board ride reads an animated prop and keeps the entered stance on it.
 * Upper-body overlays can work during any of the three actions.
 *
 * Owner to implementation: the public `AutoMovieMotionHumanRide.Surface` binds
 * these law records; each plans through `carrier/internal` (ice, medium, board,
 * swing and seesaw planners) or `carrier/snow/internal` (snow glide admission
 * and plan). The planners compose only lower laws: the rider hold, the ride
 * and the mount push.
 */
/**
 * Glide, transfer blade supports, turn or ease to rest on level ice.
 */
export const humanSurfaceSkate: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSurface.ISkateParams> =
  {
    name: "skate",
    interrupts: HUMAN_SURFACE_AT_END,
    yields: HUMAN_SURFACE_YIELDS,
    plan: (context: Parameters<typeof prepareHumanIceSkate>[0]) =>
      prepareSwungArms(prepareHumanIceSkate(context), context.body),
  };
