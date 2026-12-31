import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { readsOmitted } from "./readsOmitted";

/** No reader may have come with the clock, and both ends must have fixed seconds that no later retiming can move. */
export function canOmitWays(
  skipped: ReadonlySet<number>,
  timed: AutoMovieKinematicsStepPlaying.ITimed,
): boolean {
  const { schedule, staging } = timed;
  if (schedule.missed.length || readsOmitted(skipped, timed)) return false;
  const fixed = new Set<number>([0]);
  for (const [index, moment] of staging.moments.entries())
    if (moment.second !== null && moment.shift === 0 &&
      Object.is(moment.second, schedule.seconds[index])) fixed.add(index);
  const neighbors: number[][] = [];
  for (const { from, to, least, most } of staging.durations) {
    if (least !== most || Math.abs(least) === Infinity ||
      schedule.seconds[to]! - schedule.seconds[from]! !== least) continue;
    (neighbors[from] ??= []).push(to);
    (neighbors[to] ??= []).push(from);
  }
  for (const index of fixed)
    for (const other of neighbors[index] ?? []) fixed.add(other);
  for (const index of skipped) {
    const { from, to, statement } = staging.statements[index]!;
    if (!fixed.has(from) || !fixed.has(to) || statement.type !== "path" ||
      statement.course.type !== "points") return false;
    const duration = schedule.seconds[to]! - schedule.seconds[from]!;
    // A keyed interval whose cubic coefficients overflow may need a split, with a finding of its own.
    const cube = duration * duration * duration;
    const written = duration > staging.staging.tolerance.time && cube < Infinity && 1 / cube < Infinity &&
      statement.course.points.every(({ place }) => [place.x, place.y, place.z].every((value) =>
        Math.abs(6 * value / cube) < Infinity));
    if (!written) return false;
  }
  return true;
}
