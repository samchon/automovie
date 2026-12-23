
import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { basis } from "./basis";
import { jet } from "./jet";
import { width } from "./width";
import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";

/** Read a relief's height and its station and phase partials. */
export function height(
  relief: IAutoMovieLoftRelief,
  s: number,
  t: number,
): [number, number, number] {
  const s0: number = relief.stations.start;
  const s1: number = relief.stations.end;
  if (s <= s0 || s >= s1) return [0, 0, 0];
  if (relief.shift !== undefined) {
    const j: number[] = jet(relief, s, t);
    return [j[0]!, j[1]!, j[2]!];
  }
  const span: number = width(relief);
  const offset: number = positiveModulo(t - relief.phases.start, 2 * Math.PI);
  if (offset >= span) return [0, 0, 0];
  const u: number = ((s - s0) / (s1 - s0)) * (relief.rows - 3);
  const v: number = (offset / span) * (relief.columns - 3);
  const [iu, wu, du] = basis(u, relief.rows);
  const [iv, wv, dv] = basis(v, relief.columns);
  let d: number = 0;
  let ds: number = 0;
  let dt: number = 0;
  for (let a: number = 0; a < 4; a++)
    for (let b: number = 0; b < 4; b++) {
      const h: number = relief.heights[(iu + a) * relief.columns + iv + b]!;
      d += wu[a]! * wv[b]! * h;
      ds += du[a]! * wv[b]! * h;
      dt += wu[a]! * dv[b]! * h;
    }
  return [
    d,
    (ds * (relief.rows - 3)) / (s1 - s0),
    (dt * (relief.columns - 3)) / span,
  ];
}
