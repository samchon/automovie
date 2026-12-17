import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { HUMAN_LEG_SITES_THIGH_DEPTH_ON_THIGH } from "./HUMAN_LEG_SITES_THIGH_DEPTH_ON_THIGH";

/**
 * The thigh's depth at its tape site, seated and compressed as the survey
 * takes it.
 *
 * @param measures A person's resolved measures: the sex and the thigh girth.
 * @returns The thigh's depth, mm.
 */
export function humanLegSitesThighDepth(
  measures: IAutoMovieHumanBodyMeasures,
): number {
  const fit: IThighDepthFit =
    HUMAN_LEG_SITES_THIGH_DEPTH_ON_THIGH[measures.sex === AutoMovieHumanSex.Female
      ? 0
      : 1];
  return fit.a + fit.b * measures.thighCircumference;
}

interface IThighDepthFit {
  readonly a: number;
  readonly b: number;
}
