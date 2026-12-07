import type { IAutoMovieHumanLegAnkleSeam } from "@automovie/interface";

import { HUMAN_LEG_SAMPLING_PHASES } from "../../leg/leg-sampling/HUMAN_LEG_SAMPLING_PHASES";
import { humanPolarSectionRadius } from "../../loft-curves/polar-section/humanPolarSectionRadius";

/**
 * The ring's radius about a centre at each leg phase, less the leg law's own
 * radius there: the ring's difference from the law.
 *
 * @param ring The ring in the section plane, canonical, `[x, z]`.
 * @param centre The law's own centre at the ring.
 * @param radii The law's radii at the leg's phases.
 */
export function humanLegAnkleSeamResidual(
  ring: IAutoMovieHumanLegAnkleSeam.ResidualRing,
  centre: IAutoMovieHumanLegAnkleSeam.ResidualCentre,
  radii: readonly number[],
): number[] {
  return HUMAN_LEG_SAMPLING_PHASES.map(
    (t: number, j: number): number =>
      humanPolarSectionRadius(ring, centre, t) - radii[j]!,
  );
}
