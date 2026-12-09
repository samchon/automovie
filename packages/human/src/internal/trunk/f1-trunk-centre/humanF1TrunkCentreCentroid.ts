import type { IAutoMovieViewChain } from "@automovie/interface";

import { HUMAN_F1_TRUNK_CENTRE_PARAMS } from "../../../generation/f1/HUMAN_F1_TRUNK_CENTRE_PARAMS";
import { computeHumanSectionCentroid } from "../../trunk-connections/trunk-centre/computeHumanSectionCentroid";

/**
 * Compute a conic section's area centroid using the F1 preset quadrature
 * resolution (`HUMAN_F1_TRUNK_CENTRE_PARAMS.quadraturePhases`).
 */
export function humanF1TrunkCentreCentroid(
  section: IAutoMovieViewChain.ISection,
): [number, number] {
  return computeHumanSectionCentroid(
    section,
    HUMAN_F1_TRUNK_CENTRE_PARAMS.quadraturePhases,
  );
}
