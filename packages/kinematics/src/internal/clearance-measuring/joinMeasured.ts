import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";

/**
 * Join entries of one pair with one answer that follow each other without a gap of time, and order
 * all by both links and by time.
 *
 * The least distance of both counts, with its second. A least one that is unknown stays unknown.
 */
export function joinMeasured(
  measured: readonly IMeasured[],
): readonly IMeasured[] {
  const groups: Map<string, IMeasured[]> = new Map();
  for (
    const one of
    [...measured].sort(
      (a, b) => a.clearance.interval.start - b.clearance.interval.start,
    )
  ) {
    const { away, clearance: { a, b, answer, gap, interval, missing, statement }, yields } = one;
    const key: string = JSON.stringify([
      a.body,
      a.link,
      b.body,
      b.link,
      statement,
      gap,
      away,
      yields,
      answer,
      missing,
    ]);
    const group: IMeasured[] = groups.get(key) ?? [];
    groups.set(key, group);
    const before: IMeasured | undefined = group.at(-1);
    if (before === undefined || interval.start > before.clearance.interval.end) {
      group.push(one);
      continue;
    }
    const isNearer: boolean = (one.clearance.least ??
      -Infinity) <
      (before.clearance.least ??
      -Infinity);
    group[group.length - 1] = {
      ...before,
      clearance: {
        ...(isNearer ? one : before).clearance,
        interval: { start: before.clearance.interval.start, end: Math.max(before.clearance.interval.end, interval.end) },
      },
    };
  }
  return [...groups.values()].flat().sort((
    { clearance: one },
    { clearance: other },
  ) =>
    one.a.body - other.a.body || one.a.link - other.a.link || one.b.body - other.b.body || one.b.link - other.b.link ||
    one.interval.start - other.interval.start || one.statement - other.statement);
}

type IMeasured = AutoMovieKinematicsClearanceMeasuring.IMeasured;
