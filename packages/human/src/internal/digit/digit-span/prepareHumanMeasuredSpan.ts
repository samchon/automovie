import type { IAutoMovieHumanDigitSpan } from "@automovie/interface";

import { humanMonotoneCubicPrepareInterpolate } from "../../loft-curves/monotone-cubic/humanMonotoneCubicPrepareInterpolate";

/**
 * Interpolate calipers in physical arc length. The harmonic slope is zero
 * at a reversal and shared by adjacent bones, including unequal lengths.
 * Each component scales independently from its first observed section.
 */
export function prepareHumanMeasuredSpan(
  stations: readonly (readonly [number, IAutoMovieHumanDigitSpan.IKnot])[],
  root: readonly [number, number, number],
): (s: number) => [number, number, number] {
  let previous: number = -Infinity;
  for (const [s] of stations) {
    if (!Number.isFinite(s) || s <= previous)
      throw new Error("Measured stations must be finite and increasing");
    previous = s;
  }
  function channel(
    key: keyof IAutoMovieHumanDigitSpan.IKnot,
    initial: number,
  ): (s: number) => number {
    const first: number = stations[0]![1][key];
    return humanMonotoneCubicPrepareInterpolate(
      stations.map((
        [s, knot]: readonly [number, IAutoMovieHumanDigitSpan.IKnot],
      ): [number, number] => {
        const value: number = initial * (knot[key] / first);
        if (!Number.isFinite(value) || value <= 0)
          throw new Error("Scaled calipers must be finite and positive");
        return [s, value];
      }),
    );
  }
  const width: (s: number) => number = channel("width", root[0]);
  const palmar: (s: number) => number = channel("palmar", root[1]);
  const dorsal: (s: number) => number = channel("dorsal", root[2]);
  return (s: number): [number, number, number] => {
    const w: number = width(s);
    const p: number = palmar(s);
    const d: number = dorsal(s);
    if (!(w > 0 && p > 0 && d > 0 && Number.isFinite(w + p + d)))
      throw new Error("Invalid measured digit section");
    return [w, p, d];
  };
}
