import type { AutoMovieVector3Tuple, IAutoMovieLoftRelief, IAutoMovieLoftSurfaceJet } from "@automovie/interface";
import { AutoMovieEngineLoftRelief } from "../../../geometry/AutoMovieEngineLoftRelief";

/** Add every relief's displacement jet to a surface jet in place. */
export function jet(
  value: IAutoMovieLoftSurfaceJet,
  reliefs: readonly IAutoMovieLoftRelief[],
  s: number,
  t: number,
): void {
  for (const relief of reliefs) {
    const h: number[] = AutoMovieEngineLoftRelief.jet(relief, s, t);
    if (h.every((x: number): boolean => x === 0)) continue;
    if (relief.bearing !== undefined) {
      // A direction field varies along the station as well: the product rule over `h e` with every partial of `e`.
      const [e, es, et, ess, est, ett] = AutoMovieEngineLoftRelief.bearing(
        relief,
        s,
        t,
      ) as [
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
      ];
      value.p = sum(value.p, scale(e, h[0]!));
      value.s = sum(value.s, scale(e, h[1]!), scale(es, h[0]!));
      value.t = sum(value.t, scale(e, h[2]!), scale(et, h[0]!));
      value.ss = sum(
        value.ss,
        scale(e, h[3]!),
        scale(es, 2 * h[1]!),
        scale(ess, h[0]!),
      );
      value.st = sum(
        value.st,
        scale(e, h[4]!),
        scale(et, h[1]!),
        scale(es, h[2]!),
        scale(est, h[0]!),
      );
      value.tt = sum(
        value.tt,
        scale(e, h[5]!),
        scale(et, 2 * h[2]!),
        scale(ett, h[0]!),
      );
      continue;
    }
    const [e, e1, e2]: [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ] = AutoMovieEngineLoftRelief.direction(relief, t);
    value.p = sum(value.p, scale(e, h[0]!));
    value.s = sum(value.s, scale(e, h[1]!));
    value.t = sum(sum(value.t, scale(e, h[2]!)), scale(e1, h[0]!));
    value.ss = sum(value.ss, scale(e, h[3]!));
    value.st = sum(sum(value.st, scale(e, h[4]!)), scale(e1, h[1]!));
    value.tt = sum(
      sum(sum(value.tt, scale(e, h[5]!)), scale(e1, 2 * h[2]!)),
      scale(e2, h[0]!),
    );
  }
}

/** Sum vectors left to right from zero, as the surface jet does. */
function sum(...vectors: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple {
  const out: AutoMovieVector3Tuple = [0, 0, 0];
  for (const vector of vectors)
    for (let k: number = 0; k < 3; k++) out[k] += vector[k]!;
  return out;
}

/** Scale a vector component-wise. */
function scale(
  vector: readonly number[],
  factor: number,
): AutoMovieVector3Tuple {
  return [vector[0]! * factor, vector[1]! * factor, vector[2]! * factor];
}
