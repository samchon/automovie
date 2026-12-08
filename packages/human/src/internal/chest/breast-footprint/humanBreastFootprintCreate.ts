import type { IAutoMovieHumanBreastFootprint } from "@automovie/interface";

import type { IHumanBreastFootprintParams } from "../../trunk-connections/breast-geometry/IHumanBreastFootprintParams";
import { createHumanBreastFootprint } from "../../trunk-connections/breast-geometry/createHumanBreastFootprint";
import { HUMAN_BREAST_FOOTPRINT_REACH } from "./HUMAN_BREAST_FOOTPRINT_REACH";
import { HUMAN_BREAST_FOOTPRINT_UPPER } from "./HUMAN_BREAST_FOOTPRINT_UPPER";

/**
 * Construct a breast footprint using injected parameters (defaulting to the
 * conventional chest-wall footprint ratios).
 */
export function humanBreastFootprintCreate(
  lateral: number,
  lower: number,
  params: IHumanBreastFootprintParams = {
    upperToLowerRatio: HUMAN_BREAST_FOOTPRINT_UPPER,
    lateralReachRatio: HUMAN_BREAST_FOOTPRINT_REACH,
    minLowerReachMm: 1,
  },
): IAutoMovieHumanBreastFootprint.IFootprint {
  return createHumanBreastFootprint(lateral, lower, params);
}
