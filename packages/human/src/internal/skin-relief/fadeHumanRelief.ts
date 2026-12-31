import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * e to the power of minus `power`, for the profiles of lines, furrows and pits.
 *
 * For |r| <= a = 1/16, replace the quartic term by a²r²/24.
 * Their difference is r²(a² - r²)/24, at most a⁴/96. Including
 * the remaining terms, the relative error is at most
 * exp(a) (a⁴/96 + exp(a) a⁵/120) < 1.79e-7 before roundoff.
 * At 12 + a the absolute tail is below 5.78e-6 and counts as zero.
 *
 * @param power Power, not below 0.
 */
export function fadeHumanRelief(power: number): number {
  const k: number = Math.round(power * STEPS);
  if (k >= FADES.length) return 0;
  const r: number = power - k / STEPS;
  return FADES[k]! * (1 - r * (1 - r * (SECOND - r / 6)));
}

/** Stored powers in a step of one. */
const STEPS: number = 8;

/** Even coefficient of the cubic on one half step. */
const SECOND: number = 0.5 + 1 / (4 * STEPS * STEPS * 24);

const FADES: Float64Array = Float64Array.from(
  { length: 12 * STEPS + 1 },
  (_, k: number): number => AutoMovieGeometryMath.exp(-k / STEPS),
);
