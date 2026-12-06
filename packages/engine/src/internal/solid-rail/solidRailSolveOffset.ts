import type { AutoMovieVector3Tuple, IAutoMovieSolidSurface } from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

export function solidRailSolveOffset(
  along: (l: number) => IAutoMovieSolidSurface.IJet | null,
  d: readonly [number, number],
  from: Readonly<AutoMovieVector3Tuple>,
  width: number,
  steps: number,
  rounding: number,
  start?: number,
): number | null {
  if (width <= 0) return null;
  const j0: IAutoMovieSolidSurface.IJet | null = along(0);
  if (j0 === null) return null;
  const speed: number = AutoMovieEngineSolidVector.norm(
    AutoMovieEngineSolidVector.combine([
      [d[0], j0.u],
      [d[1], j0.v],
    ]),
  );
  if (speed <= 0) return null;
  let l: number = (start ?? width) / speed;
  for (let step: number = 0; step < steps; step++) {
    const j: IAutoMovieSolidSurface.IJet | null = along(l);
    if (j === null) return null;
    const r: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
      j.p,
      from,
    );
    const chord: number = AutoMovieEngineSolidVector.norm(r);
    const miss: number = chord - width;
    const rate: number =
      AutoMovieEngineSolidVector.dot(
        r,
        AutoMovieEngineSolidVector.combine([
          [d[0], j.u],
          [d[1], j.v],
        ]),
      ) / chord;
    if (rate <= 0) return null;
    const converged: boolean =
      Math.abs(miss) <= rounding * (width + AutoMovieEngineSolidVector.norm(from));
    l -= miss / rate;
    if (converged) return along(l) === null ? null : l;
  }
  return null;
}
