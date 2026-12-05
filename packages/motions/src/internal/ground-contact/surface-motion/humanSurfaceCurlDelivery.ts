import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanSurface,
} from "@automovie/interface";
import { prepareHumanCurlDelivery } from "../../surface-glide/prepareHumanCurlDelivery";
import { HUMAN_SURFACE_AT_END } from "./HUMAN_SURFACE_AT_END";
import { HUMAN_SURFACE_YIELDS } from "./HUMAN_SURFACE_YIELDS";

/**
 * Slide on a flat leading shoe with a trailing forefoot for a curling
 * delivery.
 */
export const humanSurfaceCurlDelivery: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSurface.ICurlDeliveryParams> =
  {
    name: "curlDelivery",
    interrupts: HUMAN_SURFACE_AT_END,
    yields: HUMAN_SURFACE_YIELDS,
    plan: prepareHumanCurlDelivery,
  };
