import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";

export function solidRailSolveOffset(
  along: (l: number) => ISolidSurfaceJet1 | null,
  d: readonly [number, number],
  from: Readonly<AutoMovieVector3Tuple>,
  width: number,
  steps: number,
  rounding: number,
  start?: number,
): number | null {
  if (!(width > 0 && Number.isFinite(width))) return null;
  const j0: ISolidSurfaceJet1 | null = along(0);
  if (j0 === null) return null;
  const speed: number = AutoMovieCoreSolidVector.norm(
    AutoMovieCoreSolidVector.combine([
      [d[0], j0.u],
      [d[1], j0.v],
    ]),
  );
  if (!(speed > 0 && Number.isFinite(speed))) return null;
  let l: number = (start ?? width) / speed;
  if (!(l > 0 && Number.isFinite(l))) return null;
  const tolerance: number =
    rounding * (width + AutoMovieCoreSolidVector.norm(from));
  if (!(tolerance >= 0 && Number.isFinite(tolerance))) return null;
  let lower: number = 0;
  let upper: number = Infinity;
  for (let step: number = 0; step < steps; step++) {
    const j: ISolidSurfaceJet1 | null = along(l);
    if (j === null) return null;
    const r: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(j.p, from);
    const chord: number = AutoMovieCoreSolidVector.norm(r);
    if (!(chord > 0 && Number.isFinite(chord))) return null;
    const miss: number = chord - width;
    const rate: number =
      AutoMovieCoreSolidVector.dot(
        r,
        AutoMovieCoreSolidVector.combine([
          [d[0], j.u],
          [d[1], j.v],
        ]),
      ) / chord;
    if (!(rate > 0 && Number.isFinite(rate))) return null;
    if (Math.abs(miss) <= tolerance) return l;
    // The chord grows along the forward ray. Once it crosses the target,
    // bisect whenever Newton would leave the remaining interval.
    if (miss < 0) lower = l;
    else upper = l;
    const next: number = l - miss / rate;
    if (next > lower && next < upper) l = next;
    else if (upper === Infinity) return null;
    else l = lower + (upper - lower) / 2;
  }
  return null;
}
