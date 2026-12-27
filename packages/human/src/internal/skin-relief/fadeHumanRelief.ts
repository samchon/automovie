import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * e to the power of minus `power`, for the profiles of lines, furrows and pits.
 *
 * Between two stored powers it takes three terms of the series, which leaves (1/16)^4 / 24 = 6.4e-7 of
 * the value. Beyond the last one the value is below 6.2e-6 and counts as nothing.
 *
 * @param power Power, not below 0.
 */
export function fadeHumanRelief(power: number): number {
  const k: number = Math.round(power * STEPS);
  if (k >= FADES.length) return 0;
  const r: number = power - k / STEPS;
  return FADES[k]! * (1 - r * (1 - r * (0.5 - r / 6)));
}

/** Stored powers in a step of one. */
const STEPS: number = 8;

const FADES: Float64Array = Float64Array.from(
  { length: 12 * STEPS + 1 },
  (_, k: number): number => AutoMovieGeometryMath.exp(-k / STEPS),
);
