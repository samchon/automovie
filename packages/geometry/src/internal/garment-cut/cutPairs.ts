import type { ICutSide } from "./ICutSide";
import type { ICutStitch } from "./ICutStitch";

/**
 * Match two sewn sides station by station, and restart at every notch.
 *
 * The sides share the union of their relative subdivisions. Any difference in
 * length is spread evenly between two notches. Between corners they get stations at the
 * finest spacing of the pieces that they belong to.
 *
 * @param mark Whether `b` receives each notch of `a` at the same distance.
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): a seam cut at the notches of both sides
 */
export function cutPairs(
  id: string,
  a: ICutSide,
  b: ICutSide,
  mark: boolean,
): ICutStitch {
  const pairs: { a: number; b: number; id: string | null }[] = [];
  const near: number = a.spans[0]!.run.near;
  const spacing: number = [...a.spans, ...b.spans].reduce(
    (least, { run }) => Math.min(least, run.spacing ?? Infinity),
    Infinity,
  );
  // Per-call sorted index of existing station parameters per run (avoids O(S^2) scans).
  const sortedKeysByRun: Map<ICutSide["spans"][number]["run"], number[]> =
    new Map();
  const sortedBreaksA: readonly number[] = [...a.breaks].sort((x, y) => x - y);
  const sortedBreaksB: readonly number[] = [...b.breaks].sort((x, y) => x - y);

  for (const [notch, distance] of a.marks) {
    const other: number | undefined = b.marks.get(notch) ??
      (mark ? distance : undefined);
    if (other === undefined || other > b.length + near)
      throw new RangeError(`Unpaired notch ${notch}`);
    if (mark && !b.marks.has(notch)) station(b, other, notch);
    pairs.push({ a: distance, b: other, id: notch });
  }
  for (const notch of b.marks.keys())
    if (!a.marks.has(notch)) throw new RangeError(`Unpaired notch ${notch}`);
  pairs.sort((p: { a: number }, q: { a: number }): number => p.a - q.a);
  if (pairs[0]?.a !== 0) pairs.unshift({ a: 0, b: 0, id: null });
  if (pairs[pairs.length -
    1]!.a !== a.length)
    pairs.push({ a: a.length, b: b.length, id: null });
  const result: ICutStitch = { id, a: [], b: [], notches: [] };
  for (let i: number = 1; i < pairs.length; ++i) {
    const left = pairs[i - 1]!;
    const right = pairs[i]!;
    const da: number = right.a - left.a;
    const db: number = right.b - left.b;
    if (da <= 0 || db <= 0)
      throw new RangeError(`Notches out of order on ${id}`);
    const length: number = Math.max(da, db);
    const [own, others] = [
      shares(sortedBreaksA, left.a, da, length),
      shares(sortedBreaksB, left.b, db, length),
    ];
    // As `_match_to_fractions` of the source: corners of the two sides that lie this near
    // each other are one, since two stations there would hold a sliver of cloth.
    const tolerance: number = Math.min(
      1e-2,
      leastStep(own) / 2,
      leastStep(others) / 2,
    );
    const matchedOthers: Set<number> = new Set();
    const stops: [a: number, b: number][] = [];
    let otherCursor: number = 0;
    for (const t of own) {
      while (
        otherCursor < others.length &&
        others[otherCursor]! <= t - tolerance
      )
        ++otherCursor;
      const candidate: number | undefined = others[otherCursor];
      if (candidate !== undefined && Math.abs(candidate - t) < tolerance) {
        stops.push([t, candidate]);
        matchedOthers.add(candidate);
      } else {
        stops.push([t, t]);
      }
    }
    for (const t of others) if (!matchedOthers.has(t)) stops.push([t, t]);
    // Subdivide each interval between compulsory corners independently. A
    // separate grid across the whole seam can land arbitrarily near a corner.
    stops.sort((x, y): number => x[0] - y[0]);
    if (i === 1) {
      result.a.push(station(a, left.a));
      result.b.push(station(b, left.b));
      result.notches.push(left.id);
    }
    for (let k: number = 1; k < stops.length; ++k) {
      const [from, to] = [stops[k - 1]!, stops[k]!];
      const reach: number = Math.max(
        (to[0] - from[0]) * da,
        (to[1] - from[1]) * db,
      );
      const steps: number = Math.max(1, Math.ceil(reach / spacing));
      if (steps >= 0xffffffff) throw new RangeError("Too many seam stations");
      for (let j: number = 1; j <= steps; ++j) {
        const [s, t] = j === steps
          ? to
          : [0, 1].map(
              (side) => from[side]! + (to[side]! - from[side]!) * (j / steps),
            );
        result.a.push(station(a, left.a + s! * da));
        result.b.push(station(b, left.b + t! * db));
        result.notches.push(
          j === steps && k === stops.length - 1 ? right.id : null,
        );
      }
    }
  }
  return result;

  /** Shares of a stretch at which one side has a corner, both ends included. */
  function shares(
    sortedBreaks: readonly number[],
    start: number,
    stretch: number,
    length: number,
  ): number[] {
    const found: number[] = [0];
    // Binary search for the first break strictly inside `(start, start + stretch)`.
    let lo: number = 0;
    let hi: number = sortedBreaks.length;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (sortedBreaks[mid]! <= start) lo = mid + 1;
      else hi = mid;
    }
    const end: number = start + stretch;
    for (let idx: number = lo; idx < sortedBreaks.length; ++idx) {
      const at: number = sortedBreaks[idx]!;
      if (at >= end) break;
      const t: number = (at - start) / stretch;
      if ((t - found.at(-1)!) * length > near && (1 - t) * length > near)
        found.push(t);
    }
    found.push(1);
    return found;
  }

  function leastStep(row: readonly number[]): number {
    return row.reduce(
      (least, t, k) => k ? Math.min(least, t - row[k - 1]!) : least,
      Infinity,
    );
  }

  function getSortedRunKeys(
    run: ICutSide["spans"][number]["run"],
  ): number[] {
    let keys: number[] | undefined = sortedKeysByRun.get(run);
    if (!keys) {
      keys = Array.from(run.stations.keys()).sort((x, y) => x - y);
      sortedKeysByRun.set(run, keys);
    }
    return keys;
  }

  function station(
    side: ICutSide,
    distance: number,
    notch?: string,
  ): { index: number } {
    for (const part of side.spans) {
      if (distance > part.end + near) continue;
      const { run, from, to } = part;
      let at: number = from +
        (to -
        from) * ((distance -
        part.start) /
        (part.end -
        part.start));
      const keys: number[] = getSortedRunKeys(run);
      // Binary search for insertion position in sorted `keys`; check adjacent neighbours.
      let lo: number = 0;
      let hi: number = keys.length;
      while (lo < hi) {
        const mid: number = (lo + hi) >>> 1;
        if (keys[mid]! < at) lo = mid + 1;
        else hi = mid;
      }
      let matched: number | undefined;
      if (lo > 0 && Math.abs(keys[lo - 1]! - at) * run.length <= near)
        matched = keys[lo - 1]!;
      else if (
        lo < keys.length &&
        Math.abs(keys[lo]! - at) * run.length <= near
      )
        matched = keys[lo]!;
      if (matched !== undefined) {
        at = matched;
      } else {
        if (lo === keys.length) keys.push(at);
        else keys.splice(lo, 0, at);
      }
      if (notch) run.notches.push({ id: notch, at });
      const vertex: { index: number } = run.stations.get(at) ?? { index: -1 };
      run.stations.set(at, vertex);
      return vertex;
    }
    throw new RangeError(`Station outside seam ${id}`);
  }
}
