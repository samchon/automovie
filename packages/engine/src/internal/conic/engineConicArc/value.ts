import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

import { outside } from "./outside";
import { inverse } from "./inverse";
import type { Inverse } from "./types/Inverse";

export function value(a: number, b: number, r: number, phi: number): number {
  const selected: Inverse | null = inverse(a, b, r, phi);
  if (selected === null) throw outside(phi);
  const value: number =
    selected.t === 0
      ? selected.first
      : Math.hypot(
          ...AutoMovieEngineConicArcField.point(
            AutoMovieEngineConicFieldJet.NUMBER,
            selected.x,
            selected.y,
            selected.w,
            selected.t,
          ),
        ) * selected.scale;
  if (value <= 0)
    throw new Error(`Conic arc has no positive radius at phase ${phi}`);
  return value;
}
