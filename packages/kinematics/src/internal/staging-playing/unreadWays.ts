import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/**
 * A straight, unlimited path with no end speeds gives no duration bound.
 * Leave its moments in the clock even when no consumer reads the body.
 * Anything that might need a geometric finding stays with the path owner.
 */
export function unreadWays(
  { staging, reads, demand, leg, rigs, ridingSupports }: AutoMovieKinematicsStepPlaying.ILegAsked,
): ReadonlySet<number> {
  const skipped = new Set<number>();
  if (!demand?.unread.length || leg.second !== -Infinity || rigs || ridingSupports?.length ||
    staging.staging.clearance !== null || staging.choices.length || staging.cycles.length ||
    staging.leftOut?.length || staging.durations.some(({ prefers }) =>
      prefers !== null && typeof prefers !== "number") ||
    !demand.unread.some((index) => staging.statements[index]!.statement.type === "path"))
    return skipped;
  const busy = new Set(demand.unknowns.map(({ unknown }) => unknown.body));
  const owner = new Map<number, number>();
  for (const { rig, start, pickup, simulates } of staging.bodies) {
    if (rig.rig.loose?.length || pickup !== undefined || simulates?.length ||
      (start && (start.in.type !== "fixed" || start.in.body !== -1))) return skipped;
  }
  // Only independent base and path rows on a static clock. No later
  // decision, frame, contact or physical response can widen this demand.
  for (const [index, one] of staging.statements.entries()) {
    const { statement } = one;
    if (statement.type === "instant" && statement.at?.type !== "event") continue;
    if (statement.type !== "base" && statement.type !== "path") return skipped;
    if (one.cuts.length || one.statements.length) return skipped;
    const row = reads.statements[index]!;
    for (const { body } of row.unknowns) {
      if (owner.has(body) && owner.get(body) !== index) busy.add(body);
      else owner.set(body, index);
    }
    for (const frame of one.frames) {
      if (frame.type !== "fixed") return skipped;
      if (frame.body >= 0 && (statement.type !== "path" || frame !== one.frames[0])) busy.add(frame.body);
    }
  }
  for (const index of demand.unread) {
    const one = staging.statements[index]!;
    const [frame, within] = one.frames;
    if (frame?.type !== "fixed" || frame.link !== 0 || frame.body < 0 || frame.site >= 0 ||
      within?.type !== "fixed" || within.body !== -1 || busy.has(frame.body) ||
      owner.get(frame.body) !== index || !straight(one)) continue;
    const { rig } = staging.bodies[frame.body]!;
    if (rig.carriers.length || rig.rig.relations?.length) continue;
    skipped.add(index);
  }
  return skipped;
}

/** Two distinct points, no corners, heading, shifts, passes or intermediate clocks. */
function straight({ statement, from, to }: IAutoMovieResolvedStatement): boolean {
  if (statement.type !== "path" || from < 0 || to < 0 || from === to) return false;
  const { course, pace } = statement;
  if (course.type !== "points" || course.points.length !== 2 || course.attitude.type !== "free" ||
      (course.round ?? 0) !== 0 ||
      !(pace.type === "keyed" ||
        (pace.type === "eased" && (pace.peak ?? 0.5) === 0.5 && (pace.passes ?? 1) === 1))) return false;
  for (const { at, place, velocity, corner, incoming, shift } of course.points)
    if (at || corner || incoming || shift || ![place.x, place.y, place.z].every(Number.isFinite) ||
      (velocity && (velocity.x !== 0 || velocity.y !== 0 || velocity.z !== 0))) return false;
  const a = course.points[0]!.place;
  const b = course.points[1]!.place;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const squared = dx * dx + dy * dy + dz * dz;
  return squared > 0 && Number.isFinite(squared);
}

/** Both ends must have fixed seconds that no later retiming can move. */
export function canOmitWays(
  skipped: ReadonlySet<number>,
  { schedule, staging }: AutoMovieKinematicsStepPlaying.ITimed,
): boolean {
  if (schedule.missed.length) return false;
  const fixed = new Set<number>([0]);
  for (const [index, moment] of staging.moments.entries())
    if (moment.second !== null && moment.shift === 0 &&
      Object.is(moment.second, schedule.seconds[index])) fixed.add(index);
  const neighbors: number[][] = [];
  for (const { from, to, least, most } of staging.durations) {
    if (least !== most || !Number.isFinite(least) ||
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
    if (!Number.isFinite(duration) || duration <= staging.staging.tolerance.time) return false;
    // A short keyed interval may need a split, with a finding of its own.
    const cube = duration * duration * duration;
    if (!Number.isFinite(cube) || !Number.isFinite(1 / cube)) return false;
    for (const { place } of statement.course.points)
      if (![place.x, place.y, place.z].every((value) =>
        Number.isFinite(6 * value / cube))) return false;
  }
  return true;
}
