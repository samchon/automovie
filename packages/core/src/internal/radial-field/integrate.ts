import type { IAutoMovieIntegrateRadialField } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { IRadialIntegral } from "./IRadialIntegral";
import type { Point } from "./Point";
import { flux } from "./flux";
import { gauss } from "./gauss";
import { integrateRadialFieldCross } from "./integrateRadialFieldCross";

/*
 * Integrate one sphere over its nearest-site cell, with zero field outside its
 * disk.
 */
export function integrate(
  polygon: Point[],
  site: IAutoMovieIntegrateRadialField.ISite,
  radius2: number,
  power: 2 | 3,
): IRadialIntegral {
  const q0: number = 1 - (site.z * site.z) / radius2;
  const result: IRadialIntegral = { integral: 0, gradient: [0, 0] };
  if (q0 <= 0 || polygon.length < 3) return result;
  const support2: number = radius2 * q0;
  const exterior: number = (radius2 *
    powBinary64(q0, power + 1)) /
    (2 *
    (power +
    1));
  for (let i: number = 0; i < polygon.length; ++i) {
    const original: Point = polygon[i]!;
    const next: Point = polygon[(i + 1) % polygon.length]!;
    const a: Point = [original[0] - site.x, original[1] - site.y];
    const edge: Point = [next[0] - original[0], next[1] - original[1]];
    const aa: number = edge[0] * edge[0] + edge[1] * edge[1];
    if (aa === 0) continue;
    const bb: number = 2 * (a[0] * edge[0] + a[1] * edge[1]);
    const cc: number = a[0] * a[0] + a[1] * a[1] - support2;
    const scale: number = Math.max(aa, Math.abs(bb), Math.abs(cc));
    // Detects overflow of this code's own quadratic coefficients, not an
    // invalid input.
    if (scale === Infinity)
      throw new Error("Radial support intersection exceeds finite arithmetic");
    // Coefficients have squared coordinate units. Dividing all three by one
    // scale preserves the edge roots without squaring that unit scale again.
    const scaledA: number = aa / scale;
    const scaledB: number = bb / scale;
    const scaledC: number = cc / scale;
    const discriminant: number = scaledB * scaledB - 4 * scaledA * scaledC;
    const cuts: number[] = [0, 1];
    if (discriminant > 0) {
      const root: number = Math.sqrt(discriminant);
      for (const t of [
        (-scaledB - root) / (2 * scaledA),
        (-scaledB + root) / (2 * scaledA),
      ])
        if (t > 0 && t < 1) cuts.push(t);
    }
    cuts.sort((a: number, b: number): number => a - b);
    function square(t: number): number {
      return (a[0] + t * edge[0]) ** 2 + (a[1] + t * edge[1]) ** 2;
    }
    for (let k: number = 0; k + 1 < cuts.length; ++k) {
      const lo: number = cuts[k]!;
      const hi: number = cuts[k + 1]!;
      const middleSquare: number = square((lo + hi) / 2);
      // Detects overflow of this code's own distance, not an invalid input.
      if (middleSquare === Infinity)
        throw new Error("Radial support distance exceeds finite arithmetic");
      if (middleSquare <= support2) {
        result.integral +=
          integrateRadialFieldCross(a, edge) *
          gauss(
            (t: number): number => flux(square(t), q0, radius2, power),
            lo,
            hi,
          );
        const height: number = gauss(
          (t: number): number =>
            powBinary64(Math.max(0, q0 - square(t) / radius2), power),
          lo,
          hi,
        );
        result.gradient[0] += edge[1] * height;
        result.gradient[1] -= edge[0] * height;
      } else {
        const first: Point = [a[0] + lo * edge[0], a[1] + lo * edge[1]];
        const last: Point = [a[0] + hi * edge[0], a[1] + hi * edge[1]];
        const numerator: number = integrateRadialFieldCross(first, last);
        const denominator: number = first[0] * last[0] + first[1] * last[1];
        // Detects overflow of this code's own flux terms, not an invalid
        // input.
        if (
          overflowsBinary64(numerator) ||
          overflowsBinary64(denominator)
        )
          throw new Error("Radial exterior flux exceeds finite arithmetic");
        result.integral += exterior * Math.atan2(numerator, denominator);
      }
    }
  }
  return result;
}
