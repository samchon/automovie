import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

import { inverse } from "./inverse";
import type { Inverse } from "./types/Inverse";

/** Read the point at a phase, without tangent or polar derivatives. */
export function point(
  a: number,
  b: number,
  r: number,
  phi: number,
): readonly [number, number] | null {
  const selected: Inverse | null = inverse(a, b, r, phi);
  if (selected === null) return null;
  const local: readonly [number, number] = AutoMovieEngineConicArcField.point(
    AutoMovieEngineConicFieldJet.NUMBER,
    selected.x,
    selected.y,
    selected.w,
    selected.t,
  );
  const x: number = local[0] * selected.scale;
  const y: number = local[1] * selected.scale;
  return selected.reverse ? [y, x] : [x, y];
}
