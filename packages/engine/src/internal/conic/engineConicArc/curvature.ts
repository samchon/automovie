import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

export function curvature(a: number, b: number, r: number): number {
  return AutoMovieEngineConicArcField.curvature(
    AutoMovieEngineConicFieldJet.NUMBER,
    a,
    b,
    r,
  );
}
