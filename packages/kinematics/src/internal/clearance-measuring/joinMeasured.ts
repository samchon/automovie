import type { IMeasured } from "./IMeasured";

/**
 * Join entries of one pair with one answer, and order all by both links and by time.
 * Two breach brackets may share a clear observation. Join them across a cut only
 * if the observations on both sides of that cut are below the limit.
 *
 * The least distance of both counts, with its second. A least one that is unknown stays unknown.
 */
export function joinMeasured(
  measured: readonly IMeasured[],
): readonly IMeasured[] {
  const groups: Map<string, IMeasured[]> = new Map();
  // A joined link answer can cover different solids on either side of a cut.
  // Keep the original units and both boundary observations for the next look.
  const joined: Map<IMeasured, IMeasured[]> = new Map();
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
      Object.is(gap, -0) ? "-0" : gap,
      away,
      yields,
      answer,
      missing,
    ]);
    const group: IMeasured[] = groups.get(key) ?? [];
    groups.set(key, group);
    const before: IMeasured | undefined = group.at(-1);
    if (
      before === undefined || interval.start > before.clearance.interval.end ||
      (answer === "below" && interval.start === before.clearance.interval.end &&
        !(before.clearance.endsBelow && one.clearance.startsBelow))
    ) {
      group.push(one);
      continue;
    }
    const isNearer: boolean = (one.clearance.least ??
      -Infinity) <
      (before.clearance.least ??
      -Infinity);
    const parts: IMeasured[] = joined.get(before) ?? [before];
    parts.push(one);
    joined.delete(before);
    const combined: IMeasured = {
      away,
      yields,
      parts,
      clearance: {
        ...(isNearer ? one : before).clearance,
        startsBelow: before.clearance.startsBelow,
        endsBelow: interval.end >= before.clearance.interval.end ? one.clearance.endsBelow : before.clearance.endsBelow,
        interval: { start: before.clearance.interval.start, end: Math.max(before.clearance.interval.end, interval.end) },
      },
    };
    joined.set(combined, parts);
    group[group.length - 1] = combined;
  }
  return [...groups.values()].flat().map((
    { clearance, ...duty }: IMeasured,
  ): IMeasured => {
    const { startsBelow: _start, endsBelow: _end, ...answer }: IMeasured["clearance"] = clearance;
    return { ...duty, clearance: answer };
  }).sort((
    { clearance: one },
    { clearance: other },
  ) =>
    one.a.body - other.a.body || one.a.link - other.a.link || one.b.body - other.b.body || one.b.link - other.b.link ||
    one.interval.start - other.interval.start || one.statement - other.statement);
}
