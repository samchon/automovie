import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { worldTotalProduct } from "./worldTotalProduct";
import { worldTotalSum } from "./worldTotalSum";

/**
 * Transform a local section position and first partials `(p, s, t)` into world
 * coordinates using the exact floating-point order of `loftWorldJet`.
 */
export function loftWorldJet1(
  localP: readonly [number, number],
  localS: readonly [number, number],
  localT: readonly [number, number],
  f0: readonly number[],
  f1: readonly number[],
): {
  p: AutoMovieVector3Tuple;
  s: AutoMovieVector3Tuple;
  t: AutoMovieVector3Tuple;
} {
  const lp0: number = localP[0];
  const lp1: number = localP[1];
  const ls0: number = localS[0];
  const ls1: number = localS[1];
  const lt0: number = localT[0];
  const lt1: number = localT[1];
  const p: AutoMovieVector3Tuple = [0, 0, 0];
  const ds: AutoMovieVector3Tuple = [0, 0, 0];
  const dt: AutoMovieVector3Tuple = [0, 0, 0];
  for (let k: number = 0; k < 3; k++) {
    const u0: number = f0[3 + k]!;
    const u1: number = f1[3 + k]!;
    const w0: number = f0[6 + k]!;
    const w1: number = f1[6 + k]!;
    p[k] = worldTotalSum(
      f0[k]!,
      worldTotalProduct(u0, lp0),
      worldTotalProduct(w0, lp1),
    );
    ds[k] = worldTotalSum(
      f1[k]!,
      worldTotalProduct(u0, ls0),
      worldTotalProduct(u1, lp0),
      worldTotalProduct(w0, ls1),
      worldTotalProduct(w1, lp1),
    );
    dt[k] = worldTotalSum(
      worldTotalProduct(u0, lt0),
      worldTotalProduct(w0, lt1),
    );
  }
  return { p, s: ds, t: dt };
}
