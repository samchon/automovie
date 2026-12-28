import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";

/**
 * Whether every load is constant inside each phase, or across one requested span.
 *
 * Require exactly constant cubics, since a small displacement can imply large
 * acceleration. Exclude external and derived frames, impacts, applied forces and
 * changes of holder, presence or placement inside a phase.
 */
export function hasStandingLoads(
  { motion, schedule, staging, influences, tracks, laid }: IMeasureContext,
  span?: IAutoMovieMotionInterval,
): boolean {
  if (tracks.length > 0 || laid !== null ||
      motion.relations.some(({ a, b }) => a.type !== "fixed" || b.type !== "fixed"))
    return false;
  if (span && (!(span.start < span.end) || !schedule.phases.some(
    ({ interval }) => interval.start <= span.start && span.end <= interval.end,
  ))) return false;
  if (motion.relations.length === 0 || influences.length > 0) return false;
  for (const { statement } of staging.statements)
    if (statement.type === "relation" && statement.load !== undefined)
      return false;
  for (const { coefficients, repeats, times, terminal } of motion.curves) {
    if (repeats !== undefined || times.length !== 2) return false;
    // The held value after the last knot can jump inside a phase.
    if (terminal && terminal.some((value, i) => value !== coefficients[4 * i])) {
      const cut = times[1]!;
      if (span ? span.start < cut && cut < span.end : schedule.phases.some(
        ({ interval }) => interval.start < cut && cut < interval.end,
      )) return false;
    }
    for (let i: number = 0; i < coefficients.length; ++i)
      if (i % 4 !== 0 && coefficients[i] !== 0) return false;
  }
  const { phases } = schedule;
  const borders: Set<number> = new Set();
  for (const { interval: { start, end } } of phases) {
    if (!(start < end)) return false;
    borders.add(start);
    borders.add(end);
  }
  // A plain relation boundary changes the selected phase. An impulse, a speed
  // condition or any other event still needs an instantaneous evaluation.
  for (const { kind, second, impulse, speed } of motion.events)
    if ((kind !== "begin" && kind !== "end") || !borders.has(second) ||
        impulse !== null || speed !== null)
      return false;
  const whole = ({ start, end }: IAutoMovieMotionInterval): boolean =>
    start < end && borders.has(start) && borders.has(end);
  for (const body of motion.bodies)
    if (body.loose.length || body.parted?.length || body.opened?.length ||
        !body.exists.every(whole) || !body.placements.every(({ interval }) => whole(interval)))
      return false;
  if (!motion.relations.every(({ interval }) => whole(interval))) return false;
  return true;
}
