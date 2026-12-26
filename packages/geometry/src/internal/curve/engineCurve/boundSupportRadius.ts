import type { IAutoMovieGenerateSupportCurve64 } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";
import {
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../../binary64/binary64Operations";

/**
 * Bound the radius of curvature `h + h''` of a support function from below over
 * the whole turn, or throw when it is not positive.
 *
 * The turn is divided into cells. A cell's radius is at least its middle value
 * less half the cell times the largest slope; where that does not decide, at
 * least the middle value less its own slope and the largest second derivative.
 * A cell neither decides is halved. The radius is not positive once a middle
 * value is no more than its own rounding.
 */
export function boundSupportRadius(
  harmonics: readonly IAutoMovieGenerateSupportCurve64.IHarmonic[],
): number {
  let slope: number = 0;
  let curvature: number = 0;
  let magnitude: number = harmonics[0]!.cosine;
  for (let n: number = 2; n < harmonics.length; ++n) {
    const amplitude: number =
      hypotBinary64(harmonics[n]!.cosine, harmonics[n]!.sine) * (n * n - 1);
    magnitude += amplitude;
    slope += amplitude * n;
    curvature += amplitude * n * n;
  }
  // Each harmonic rounds its two waves, products and sums. Its angle, up to a
  // turn, rounds three times and moves the value by the slope.
  const rounding: number =
    roundingBound(8 * harmonics.length, magnitude) +
    roundingBound(3, 2 * Math.PI * slope);
  // Detects overflow of this code's own bounds, not an invalid input.
  if (AutoMovieGeometryMath.overflowsBinary64(rounding))
    throw new Error("Support curve qualifications must remain finite");
  let lower: number = Infinity;
  const first: number = 16;
  const cells: [middle: number, half: number][] = Array.from(
    { length: first },
    (_: unknown, i: number): [number, number] => [
      (2 * Math.PI * i) / first,
      Math.PI / first,
    ],
  );
  for (let cell = cells.pop(); cell !== undefined; cell = cells.pop()) {
    const [middle, half]: [number, number] = cell;
    let radius: number = harmonics[0]!.cosine;
    let turning: number = 0;
    for (let n: number = 2; n < harmonics.length; ++n) {
      const factor: number = 1 - n * n;
      const c: number = cosBinary64(n * middle);
      const s: number = sinBinary64(n * middle);
      radius += factor * (harmonics[n]!.cosine * c + harmonics[n]!.sine * s);
      turning +=
        factor * n * (harmonics[n]!.sine * c - harmonics[n]!.cosine * s);
    }
    if (radius <= rounding)
      throw new Error(
        "Positive curvature radius remains unresolved for this support family",
      );
    let bound: number = radius - half * slope;
    if (bound <= 0)
      bound =
        radius - half * Math.abs(turning) - (half * half * curvature) / 2;
    if (bound > 0) lower = Math.min(lower, bound);
    else
      cells.push(
        [middle - half / 2, half / 2],
        [middle + half / 2, half / 2],
      );
  }
  return lower;
}
