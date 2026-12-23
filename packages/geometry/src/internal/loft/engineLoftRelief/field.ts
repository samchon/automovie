
import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { second } from "./second";
import { width } from "./width";
import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";

/**
 * Read a tensor-product net and its partials up to second order.
 *
 * Returns `[f, f_s, f_t, f_ss, f_st, f_tt]`, zero outside the window.
 */
export function field(
  relief: IAutoMovieLoftRelief,
  net: readonly number[],
  s: number,
  t: number,
): number[] {
  const s0: number = relief.stations.start;
  const s1: number = relief.stations.end;
  if (s <= s0 || s >= s1) return [0, 0, 0, 0, 0, 0];
  const span: number = width(relief);
  const offset: number = positiveModulo(t - relief.phases.start, 2 * Math.PI);
  if (offset >= span) return [0, 0, 0, 0, 0, 0];
  const su: number = (relief.rows - 3) / (s1 - s0);
  const sv: number = (relief.columns - 3) / span;
  const [iu, wu, du, eu] = second(
    ((s - s0) / (s1 - s0)) * (relief.rows - 3),
    relief.rows,
  );
  const [iv, wv, dv, ev] = second(
    (offset / span) * (relief.columns - 3),
    relief.columns,
  );
  const out: number[] = [0, 0, 0, 0, 0, 0];
  for (let a: number = 0; a < 4; a++)
    for (let b: number = 0; b < 4; b++) {
      const h: number = net[(iu + a) * relief.columns + iv + b]!;
      out[0]! += wu[a]! * wv[b]! * h;
      out[1]! += du[a]! * wv[b]! * h * su;
      out[2]! += wu[a]! * dv[b]! * h * sv;
      out[3]! += eu[a]! * wv[b]! * h * su * su;
      out[4]! += du[a]! * dv[b]! * h * su * sv;
      out[5]! += wu[a]! * ev[b]! * h * sv * sv;
    }
  return out;
}
