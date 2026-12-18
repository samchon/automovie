import type { IAutoMovieVector3 } from "@automovie/interface";

import { addOutwardIntervals as add } from "../outward-interval/addOutwardIntervals";
import { divideOutwardIntervals as divide } from "../outward-interval/divideOutwardIntervals";
import type { IOutwardInterval } from "../outward-interval/IOutwardInterval";
import { multiplyOutwardIntervals as multiply } from "../outward-interval/multiplyOutwardIntervals";
import { pointOutwardInterval as point } from "../outward-interval/pointOutwardInterval";
import { sqrtOutwardInterval } from "../outward-interval/sqrtOutwardInterval";
import { subtractOutwardIntervals as subtract } from "../outward-interval/subtractOutwardIntervals";

type IRange3 = readonly [IOutwardInterval, IOutwardInterval, IOutwardInterval];
interface IArc {
  w: IOutwardInterval;
  v: IRange3;
}

/**
 * The greatest turn, in radians, between the shortest arc from one unit
 * direction to another and every shortest arc whose directions stray from those
 * two by at most the given angles. Undefined where the ranges admit a half turn,
 * which has no one shortest arc, or a turn of half a circle between two arcs.
 *
 * The arc's quaternion, `(1 + a . b, a x b)` over its length `sqrt(2 (1 + a .
 * b))`, and its product with the inverse of the arc at hand are evaluated with
 * a range in place of each number, so the result holds every value they take
 * (Redon, Kim, Lin and Manocha 2004, "Fast Continuous Collision Detection for
 * Articulated Models", sections 3.5 and 4.1; Snyder 1992, "Interval Analysis
 * for Computer Graphics", the natural interval extension). The ranges narrow
 * with the angles.
 */
export function boundShortestArcTurn(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  fromStray: number,
  toStray: number,
): number | undefined {
  const own: IArc | undefined = arc(around(from, 0), around(to, 0));
  const any: IArc | undefined = arc(
    around(from, fromStray),
    around(to, toStray),
  );
  if (own === undefined || any === undefined) return undefined;
  const turned: IOutwardInterval = add(
    multiply(own.w, any.w),
    dot(own.v, any.v),
  );
  if (turned[0] <= 0) return undefined;
  const across: IRange3 = cross(own.v, any.v);
  const axis = (i: 0 | 1 | 2): IOutwardInterval =>
    subtract(
      subtract(multiply(own.w, any.v[i]), multiply(any.w, own.v[i])),
      across[i],
    );
  const longest: number = Math.hypot(
    ...[axis(0), axis(1), axis(2)].map(
      ([low, high]: IOutwardInterval): number => Math.max(-low, high),
    ),
  );
  return longest >= 1 ? undefined : 2 * Math.asin(longest);
}

function arc(a: IRange3, b: IRange3): IArc | undefined {
  const whole: IOutwardInterval = add(point(1), dot(a, b));
  if (whole[0] <= 0) return undefined;
  const length: IOutwardInterval = sqrtOutwardInterval(
    multiply(point(2), whole),
  );
  const [x, y, z]: IRange3 = cross(a, b);
  return {
    w: sqrtOutwardInterval(divide(whole, point(2))),
    v: [divide(x, length), divide(y, length), divide(z, length)],
  };
}

/** Every unit direction within an angle of one: its chord, axis by axis. */
function around({ x, y, z }: IAutoMovieVector3, stray: number): IRange3 {
  const chord: number = 2 * Math.sin(Math.min(stray, Math.PI) / 2);
  const axis = (value: number): IOutwardInterval => {
    const at: number = Math.min(1, Math.max(-1, value));
    return [Math.max(-1, at - chord), Math.min(1, at + chord)];
  };
  return [axis(x), axis(y), axis(z)];
}

function dot(a: IRange3, b: IRange3): IOutwardInterval {
  return add(
    add(multiply(a[0], b[0]), multiply(a[1], b[1])),
    multiply(a[2], b[2]),
  );
}

function cross(a: IRange3, b: IRange3): IRange3 {
  const axis = (i: 0 | 1 | 2, j: 0 | 1 | 2): IOutwardInterval =>
    subtract(multiply(a[i], b[j]), multiply(a[j], b[i]));
  return [axis(1, 2), axis(2, 0), axis(0, 1)];
}
