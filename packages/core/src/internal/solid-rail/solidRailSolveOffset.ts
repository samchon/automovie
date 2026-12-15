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
  if (width <= 0) return null;
  const j0: ISolidSurfaceJet1 | null = along(0);
  if (j0 === null) return null;
  const speed: number = AutoMovieCoreSolidVector.norm(
    AutoMovieCoreSolidVector.combine([
      [d[0], j0.u],
      [d[1], j0.v],
    ]),
  );
  if (speed <= 0) return null;
  let l: number = (start ?? width) / speed;
  for (let step: number = 0; step < steps; step++) {
    const j: ISolidSurfaceJet1 | null = along(l);
    if (j === null) return null;
    const r: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(j.p, from);
    const chord: number = AutoMovieCoreSolidVector.norm(r);
    const miss: number = chord - width;
    const rate: number =
      AutoMovieCoreSolidVector.dot(
        r,
        AutoMovieCoreSolidVector.combine([
          [d[0], j.u],
          [d[1], j.v],
        ]),
      ) / chord;
    if (rate <= 0) return null;
    const converged: boolean =
      Math.abs(miss) <= rounding * (width + AutoMovieCoreSolidVector.norm(from));
    l -= miss / rate;
    if (converged) return along(l) === null ? null : l;
  }
  return null;
}
