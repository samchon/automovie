import type { IAutoMovieGenerateSupportCurve64 } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import {
  hypotBinary64,
  writeSineCosine,
} from "../../binary64/binary64Operations";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";

/**
 * Bound the radius of curvature `h + h''` of a support function from below over
 * the whole turn, or throw when it is not positive.
 *
 * The turn is divided into cells. A cell's radius is at least its middle value
 * less half the cell times the largest slope. Where that does not decide, it is
 * at least the middle value less its own slope and the largest second
 * derivative. Both subtract the rounding of what they read. A cell neither
 * decides is halved. The radius is unresolved once a middle value is no more
 * than its own rounding or subdivision reaches binary64 resolution.
 */
export function boundSupportRadius(
  harmonics: readonly IAutoMovieGenerateSupportCurve64.IHarmonic[],
): number {
  const count: number = harmonics.length;
  const r0: number = harmonics[0]!.cosine;
  let slope: number = 0;
  let curvature: number = 0;
  let magnitude: number = r0;
  const cosines: Float64Array = new Float64Array(count);
  const sines: Float64Array = new Float64Array(count);
  let lastNonzero: number = 0;
  for (let n: number = 2; n < count; ++n) {
    const harmonic = harmonics[n]!;
    const hc: number = harmonic.cosine;
    const hs: number = harmonic.sine;
    cosines[n] = hc;
    sines[n] = hs;
    if (hc === 0 && hs === 0) continue;
    lastNonzero = n;
    const amplitude: number = hypotBinary64(hc, hs) * (n * n - 1);
    magnitude += amplitude;
    slope += amplitude * n;
    curvature += amplitude * n * n;
  }
  // Round both derivative bounds up past the errors of their own sums.
  slope += roundingBound(2 * count + 8, slope);
  curvature += roundingBound(2 * count + 8, curvature);
  // Each harmonic rounds its two waves, products and sums, and its waves drift
  // by at most 2n units over the angle recurrence. The angle, up to a turn,
  // rounds three times and moves the value by the slope.
  const rounding: number =
    roundingBound(8 * count + 8, magnitude) +
    roundingBound(3, 2 * Math.PI * slope);
  // The slope at a cell's middle rounds alike, and its angle moves it by the
  // second derivative.
  const slopeRounding: number =
    roundingBound(8 * count + 8, slope) +
    roundingBound(3, 2 * Math.PI * curvature);
  // Detects overflow of this code's own bounds, not an invalid input.
  if (
    AutoMovieGeometryMath.overflowsBinary64(magnitude) ||
    AutoMovieGeometryMath.overflowsBinary64(slope) ||
    AutoMovieGeometryMath.overflowsBinary64(curvature) ||
    AutoMovieGeometryMath.overflowsBinary64(rounding)
  )
    throw new Error("Support curve qualifications must remain finite");
  if (lastNonzero < 2) {
    if (r0 <= rounding)
      throw new Error(
        "Positive curvature radius remains unresolved for this support family",
      );
    return r0;
  }

  let lower: number = Infinity;
  const first: number = 16;
  const middles: number[] = new Array<number>(first);
  const halves: number[] = new Array<number>(first);
  const initialHalf: number = Math.PI / first;
  for (let i: number = 0; i < first; ++i) {
    middles[i] = (2 * Math.PI * i) / first;
    halves[i] = initialHalf;
  }
  const trig: Float64Array = new Float64Array(2);
  while (middles.length > 0) {
    const middle: number = middles.pop()!;
    const half: number = halves.pop()!;
    writeSineCosine(middle, trig, 0);
    const s1: number = trig[0]!;
    const c1: number = trig[1]!;
    let c: number = c1;
    let s: number = s1;
    let radius: number = r0;
    let turning: number = 0;
    for (let n: number = 2; n <= lastNonzero; ++n) {
      const nextC: number = c * c1 - s * s1;
      const nextS: number = s * c1 + c * s1;
      c = nextC;
      s = nextS;
      const hc: number = cosines[n]!;
      const hs: number = sines[n]!;
      if (hc === 0 && hs === 0) continue;
      const factor: number = 1 - n * n;
      radius += factor * (hc * c + hs * s);
      turning += factor * n * (hs * c - hc * s);
    }
    if (radius <= rounding)
      throw new Error(
        "Positive curvature radius remains unresolved for this support family",
      );
    let bound: number = radius - rounding - half * slope;
    if (bound <= 0)
      bound =
        radius -
        rounding -
        half * (Math.abs(turning) + slopeRounding) -
        (half * half * curvature) / 2;
    if (bound > 0) {
      lower = Math.min(lower, bound);
    } else {
      const nextHalf: number = half / 2;
      const leftMiddle: number = middle - nextHalf;
      const rightMiddle: number = middle + nextHalf;
      if (
        nextHalf === 0 ||
        leftMiddle === middle ||
        rightMiddle === middle
      )
        throw new Error(
          "Positive curvature radius remains unresolved for this support family",
        );
      middles.push(leftMiddle, rightMiddle);
      halves.push(nextHalf, nextHalf);
    }
  }
  return lower;
}
