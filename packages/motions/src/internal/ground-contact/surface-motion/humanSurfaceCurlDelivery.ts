import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanSurface,
} from "@automovie/interface";
import { prepareHumanCurlDelivery } from "../../surface-glide/prepareHumanCurlDelivery";
import {
  HUMAN_SURFACE_DATA_AT_END,
  HUMAN_SURFACE_DATA_YIELDS,
} from "./HumanSurfaceData";

/**
 * Slide on a flat leading shoe with a trailing forefoot for a curling
 * delivery.
 */
export const humanSurfaceCurlDelivery: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSurface.ICurlDeliveryParams> =
  {
    name: "curlDelivery",
    interrupts: HUMAN_SURFACE_DATA_AT_END,
    yields: HUMAN_SURFACE_DATA_YIELDS,
    plan: prepareHumanCurlDelivery,
  };
