import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

/**
 * Find the step period at which a plan fills a duration.
 *
 * Longer periods lengthen the swings, shorter ones raise the speed that the
 * first and last weight shift must give and take. So the plan's length has one
 * least value, and a duration above it is met on the slow side of that.
 *
 * @param time The plan's length at a step period, seconds.
 * @param seconds The duration to fill.
 * @param longest A period at which the plan exceeds the duration.
 * @returns The period, and the seconds by which the shortest plan still exceeds
 *   the duration; zero when it fits.
 */
export function fillDuration(
  time: (period: number) => number, seconds: number, longest: number,
): { period: number; missing: number } {
  const least: Math3.IBracketedMinimumResult = Math3.bracketedMinimum(
    time,
    0,
    longest,
    longest * 1e-9,
  );
  if (least.value > seconds)
    return { period: least.at, missing: least.value - seconds };
  return { missing: 0, period: Math3.bracketedCrossing({
    f: (period: number): number => time(period) - seconds,
    past: (value: number): boolean => value > 0,
    low: least.at, high: longest, tolerance: longest * 1e-12,
  }).low };
}
