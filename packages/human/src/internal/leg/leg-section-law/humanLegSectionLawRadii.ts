import type { IAutoMovieHumanLegTube } from "@automovie/interface";

import { humanPolarSectionRadius } from "../../loft-curves/polar-section/humanPolarSectionRadius";
import { HUMAN_LEG_SAMPLING_PHASES } from "../leg-sampling/HUMAN_LEG_SAMPLING_PHASES";

/**
 * The tube's radius about its chart origin at every leg phase.
 *
 * @param section The tube's section at a station.
 */
export function humanLegSectionLawRadii(
  section: IAutoMovieHumanLegTube.ISection,
): number[] {
  return HUMAN_LEG_SAMPLING_PHASES.map((t: number): number =>
    humanPolarSectionRadius(section.points, [0, 0], t),
  );
}
