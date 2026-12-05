import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

/** Endpoint curvature of the arc at extent `a` across extent `b`. */
export function curvature(a: number, b: number, r: number): number {
  return AutoMovieEngineConicArcField.curvature(
    AutoMovieEngineConicFieldJet.NUMBER,
    a,
    b,
    r,
  );
}
