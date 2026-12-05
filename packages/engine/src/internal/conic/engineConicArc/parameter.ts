import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

import { half } from "./half";

/** Native parameter of the ray at angle `phi` in `[0, π/2]`. */
export function parameter(
  a: number,
  b: number,
  r: number,
  phi: number,
): number {
  if (phi === 0) return 0;
  if (phi === Math.PI / 2) return 1;
  const A: number = a * Math.sin(phi);
  const B: number = b * Math.cos(phi);
  const w: number = AutoMovieEngineConicArcField.weight(
    AutoMovieEngineConicFieldJet.NUMBER,
    r,
  );
  return A <= B ? half(A / B, w) : 1 - half(B / A, w);
}
