import { AutoMovieGeometrySplineCurve } from "../../../geometry/curve/AutoMovieGeometrySplineCurve";

import { phase } from "./phase";
import type { ILoftSectionBasis } from "./ILoftSectionBasis";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";
import type { IAutoMovieLoftSectionPhase } from "../../../geometry/loft/IAutoMovieLoftSectionPhase";

/**
 * Read a prepared basis section's second-order jet at a phase.
 *
 * Throws for a station prepared without station derivatives.
 */
export function jet(
  prepared: ILoftSectionBasis.IPrepared,
  phi: number,
): IAutoMovieLoftSectionJet {
  if (prepared.kind !== "jet")
    throw new Error("The station has no prepared physical source2.");
  const q: IAutoMovieLoftSectionPhase = phase(prepared, phi);
  const first: [number, number, number, number, number, number] =
    AutoMovieGeometrySplineCurve.jet(prepared.rows[1], prepared.order, phi);
  const second: [number, number, number, number, number, number] =
    AutoMovieGeometrySplineCurve.jet(prepared.rows[2], prepared.order, phi);
  return {
    ...q,
    s: [first[0], first[1]],
    ss: [second[0], second[1]],
    st: [first[2], first[3]],
  };
}
