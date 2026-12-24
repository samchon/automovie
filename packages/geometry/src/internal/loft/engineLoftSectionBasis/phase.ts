import { AutoMovieGeometrySplineCurve } from "../../../geometry/curve/AutoMovieGeometrySplineCurve";
import type { IAutoMovieLoftSectionPhase } from "../../../geometry/loft/IAutoMovieLoftSectionPhase";
import type { ILoftSectionBasis } from "./ILoftSectionBasis";

/** Read a prepared basis section's point and phase derivatives at a phase. */
export function phase(
  prepared: ILoftSectionBasis.IPrepared,
  phi: number,
): IAutoMovieLoftSectionPhase {
  const q: [number, number, number, number, number, number] =
    AutoMovieGeometrySplineCurve.jet(prepared.rows[0], prepared.order, phi);
  return { p: [q[0], q[1]], t: [q[2], q[3]], tt: [q[4], q[5]] };
}
