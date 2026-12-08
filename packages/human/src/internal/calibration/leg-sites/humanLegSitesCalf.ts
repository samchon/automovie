import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { HUMAN_LEG_SITES_CALF_SHARE } from "./HUMAN_LEG_SITES_CALF_SHARE";

/**
 * The calf's greatest girth's height.
 *
 * @param measures A person's resolved measures, for the sex.
 * @param malleolus Lateral malleolus height, mm.
 * @param patella Mid-patella height, mm.
 * @returns The calf level above the floor, mm.
 */
export function humanLegSitesCalf(
  measures: IAutoMovieHumanBodyMeasures,
  malleolus: number,
  patella: number,
): number {
  return (
    malleolus +
    HUMAN_LEG_SITES_CALF_SHARE[measures.sex === AutoMovieHumanSex.Female ? 0 : 1] *
      (patella - malleolus)
  );
}
