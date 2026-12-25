import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { orient2d } from "../binary64/orient2d";
import { isNormalBinary64 } from "./isNormalBinary64";

export function orientSolidChart(
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
  c: Readonly<AutoMovieVector2Tuple>,
): number {
  const ax: number = a[0];
  const ay: number = a[1];
  const bx: number = b[0];
  const by: number = b[1];
  const cx: number = c[0];
  const cy: number = c[1];

  // Axis-aligned constraints need only order comparisons, even at extreme scales.
  if (ax === bx)
    return (by > ay ? 1 : by < ay ? -1 : 0) * (cx > ax ? -1 : cx < ax ? 1 : 0);
  if (ay === by)
    return (bx > ax ? 1 : bx < ax ? -1 : 0) * (cy > ay ? 1 : cy < ay ? -1 : 0);
  const x0: number = ax - cx;
  const y0: number = ay - cy;
  const x1: number = bx - cx;
  const y1: number = by - cy;

  // A point that shares a coordinate with `c` makes one product of the
  // determinant exactly zero: a difference of two finite doubles is zero only
  // when they are equal, and otherwise carries its true sign even when it
  // rounds, underflows to a subnormal or overflows. The determinant's sign is
  // then the other product's, read from signs alone. Points of one grid share
  // coordinates all the time, and without this they all took the integer path.
  if (x0 === 0 || y1 === 0) return 0 - Math.sign(y0) * Math.sign(x1);
  if (y0 === 0 || x1 === 0) return 0 + Math.sign(x0) * Math.sign(y1);
  const left: number = x0 * y1;
  const right: number = y0 * x1;
  const determinant: number = left - right;
  const bound: number = 8 * Number.EPSILON * (Math.abs(left) + Math.abs(right));

  // The filter's relative-error premise excludes subnormal intermediates.
  // Underflowed products take the exact path too, rather than hiding underflow.
  if (
    isNormalBinary64(x0) &&
    isNormalBinary64(y0) &&
    isNormalBinary64(x1) &&
    isNormalBinary64(y1) &&
    isNormalBinary64(left) &&
    isNormalBinary64(right) &&
    bound > 0 &&
    Math.abs(determinant) > bound
  )
    return determinant > 0 ? 1 : -1;
  const ax0: number = Math.abs(x0);
  const ay0: number = Math.abs(y0);
  const ax1: number = Math.abs(x1);
  const ay1: number = Math.abs(y1);
  if (
    ax0 >= SHEWCHUK_MIN_DIFF &&
    ax0 <= SHEWCHUK_MAX_DIFF &&
    ay0 >= SHEWCHUK_MIN_DIFF &&
    ay0 <= SHEWCHUK_MAX_DIFF &&
    ax1 >= SHEWCHUK_MIN_DIFF &&
    ax1 <= SHEWCHUK_MAX_DIFF &&
    ay1 >= SHEWCHUK_MIN_DIFF &&
    ay1 <= SHEWCHUK_MAX_DIFF
  ) {
    const exactShewchuk: number = orient2d(ax, ay, bx, by, cx, cy);
    return exactShewchuk > 0 ? 1 : exactShewchuk < 0 ? -1 : 0;
  }
  const values: bigint[] = finiteBinary64Grid([ax, ay, bx, by, cx, cy]);
  const exact: bigint =
    (values[2]! - values[0]!) * (values[5]! - values[1]!) -
    (values[3]! - values[1]!) * (values[4]! - values[0]!);
  return exact > 0n ? 1 : exact < 0n ? -1 : 0;
}
// Any nonzero coordinate difference inside [1e-135, 1e135] guarantees every
// degree-2 product in Shewchuk's exact orient2d expansion stays well within
// normal binary64 range [2^-1022, 2^1023] with zero overflow or underflow.
const SHEWCHUK_MIN_DIFF: number = 1e-135;

const SHEWCHUK_MAX_DIFF: number = 1e135;
