import type { IAutoMovieViewHermite } from "@automovie/interface";

import { interval } from "./interval";

/** Read the value and both parameter derivatives from one source span. */
export function read(
  curve: IAutoMovieViewHermite.ICurve,
  x: number,
): [number, number, number] {
  const last: number = curve.xs.length - 1;
  if (x <= curve.xs[0]!)
    return [
      curve.ys[0]! + (x - curve.xs[0]!) * curve.first[0]!,
      curve.first[0]!,
      x < curve.xs[0]! ? 0 : curve.second[0]!,
    ];
  if (x >= curve.xs[last]!)
    return [
      curve.ys[last]! + (x - curve.xs[last]!) * curve.first[last]!,
      curve.first[last]!,
      x > curve.xs[last]! ? 0 : curve.second[last]!,
    ];
  const k: number = interval(curve.xs, x);
  if (x === curve.xs[k]!)
    return [curve.ys[k]!, curve.first[k]!, curve.second[k]!];
  const h: number = curve.xs[k + 1]! - curve.xs[k]!;
  const t: number = (x - curve.xs[k]!) / h;
  const c: readonly number[] = curve.coefficients[k]!;
  return [
    curve.ys[k]! +
      t * (c[0]! + t * (c[1]! + t * (c[2]! + t * (c[3]! + t * c[4]!)))),
    (c[0]! +
      t * (2 * c[1]! + t * (3 * c[2]! + t * (4 * c[3]! + t * 5 * c[4]!)))) /
      h,
    (2 * c[1]! + t * (6 * c[2]! + t * (12 * c[3]! + t * 20 * c[4]!))) / h / h,
  ];
}
