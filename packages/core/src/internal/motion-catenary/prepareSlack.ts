import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICurve } from "./ICurve";
import { shape } from "./shape";

/** Routh, A Treatise on Analytical Statics (1891), ch. X.
 * With b = h/(2a), the length equation is sinh(b)/b = sqrt(L²−v²)/h.
 * Work in fractions of L for the vertex-relative signed arc and its height.
 */
export function prepareSlack(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  delta: IAutoMovieVector3,
  horizontal: number,
  chord: number,
  length: number,
): ICurve | null {
  const v: number = delta.y / length;
  const h: number = horizontal / length;
  const slack: number = (length - chord) / length;
  const squareExcess: number = (slack / h) * ((1 + chord / length) / h);
  // Take logarithms first when the squared excess overflows.
  const logRatio: number = squareExcess === Infinity
    ? (Math.log(length - Math.abs(delta.y)) +
        Math.log(length) +
        Math.log1p(Math.abs(v))) /
        2 -
      Math.log(horizontal)
    : Math.log1p(squareExcess) / 2;
  if (logRatio <= 0 || logRatio === Infinity || h <= 0) return null;
  const b: number = shape(logRatio);
  const a: number = h / (2 * b);
  const parameter: number = a * length;
  const s0: number = (v - 1) / 2 + v / Math.expm1(2 * b);
  const s1: number = s0 + 1;
  const x0: number = Math.asinh(s0 / a);
  const rise0: number = Math.hypot(a, s0);
  // The catenary parameter and its arc origin can overflow, and a unit step
  // can vanish beside a huge arc offset.
  if (
    parameter <= 0 ||
    parameter === Infinity ||
    Math.abs(x0) === Infinity ||
    s1 <= s0
  )
    return null;
  function run(s: number, fraction: number): number {
    const half: number = fraction / (Math.hypot(a, s) + rise0);
    return a * (half < 0.5 ? 2 * Math.atanh(half) : Math.asinh(s / a) - x0);
  }
  function rise(s: number, fraction: number): number {
    return fraction * ((s + s0) / (Math.hypot(a, s) + rise0));
  }
  if (
    !(Math.abs(run(s1, 1) - h) <= 128 * Number.EPSILON * h) ||
    !(Math.abs(rise(s1, 1) - v) <= 128 * Number.EPSILON)
  )
    return null;

  const ux: number = delta.x / horizontal;
  const uz: number = delta.z / horizontal;
  function point(distance: number): IAutoMovieVector3 {
    if (distance <= 0) return { ...from };
    if (distance >= length) return { ...to };
    const fraction: number = distance / length;
    const s: number = s0 + fraction;
    const metres: number = run(s, fraction) * length;
    return {
      x: from.x + ux * metres,
      y: from.y + rise(s, fraction) * length,
      z: from.z + uz * metres,
    };
  }
  return {
    length,
    taut: false,
    parameter,
    lowest: point(-s0 * length),
    point,
    tangent: (distance: number): IAutoMovieVector3 => {
      const s: number = s0 + Math.min(1, Math.max(0, distance / length));
      const norm: number = Math.hypot(a, s);
      const horizontal: number = a / norm;
      return { x: ux * horizontal, y: s / norm, z: uz * horizontal };
    },
  };
}
