import type { IAutoMoviePartPort } from "@automovie/interface";

import type { AutoMovieArchetypeSleeve } from "../../../../templates/gym/AutoMovieArchetypeSleeve";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/**
 * How a plate and a sleeve of one standard meet.
 *
 * @param diameter Of the sleeve or of the bore, metres.
 * @param input What the author states of the standard; that of an Olympic bar when absent.
 */
export function sleeveFit(
  diameter: IStandingBodies.Measure,
  input: AutoMovieArchetypeSleeve.IFitting = {},
): NonNullable<IAutoMoviePartPort["fit"]> {
  return {
    spec: input.fitSpec ?? "olympic-sleeve",
    radius: MEASURE.times(0.5, diameter),
    clearance: input.clearance ?? [0, 0.002],
  };
}
