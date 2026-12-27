import type { IAutoMovieVector2 } from "@automovie/interface";

import type { ITurnedSection } from "./ITurnedSection";

/**
 * The integrals of a simple polygon, whichever way it runs round. `x` is the distance from
 * the axis.
 *
 * Each edge makes a triangle with the point of the axis at `base`, over which the integral
 * of a product of three linear functions is a closed form.
 */
export function polygonSection(
  points: readonly IAutoMovieVector2[],
): ITurnedSection {
  const base: number = points[0]!.y;
  let [out, outOut, outOutOut, outUp, outUpUp, outOutUp] = [0, 0, 0, 0, 0, 0];
  for (const [i, { x: a, y }] of points.entries()) {
    const next: IAutoMovieVector2 = points[(i + 1) % points.length]!;
    const b: number = next.x;
    const p: number = y - base;
    const q: number = next.y - base;
    const twice: number = a * q - b * p;
    out += twice * (a + b) / 6;
    outOut += twice * (a * a + a * b + b * b) / 12;
    outOutOut += twice * (a + b) * (a * a + b * b) / 20;
    outUp += twice * (2 * a * p + a * q + b * p + 2 * b * q) / 24;
    outUpUp += twice *
      (a * (3 * p * p + 2 * p * q + q * q) + b * (p * p + 2 * p * q + 3 * q * q)) / 60;
    outOutUp += twice *
      (p * (3 * a * a + 2 * a * b + b * b) + q * (a * a + 2 * a * b + 3 * b * b)) / 60;
  }
  const sign: number = out < 0 ? -1 : 1;
  return {
    base,
    out: sign * out,
    outOut: sign * outOut,
    outOutOut: sign * outOutOut,
    outUp: sign * outUp,
    outUpUp: sign * outUpUp,
    outOutUp: sign * outOutUp,
  };
}
