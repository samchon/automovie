import type { IMotionKey } from "./IMotionKey";
import type { IMotionKeyAsk } from "./IMotionKeyAsk";

/**
 * Choose the keys whose straight lines stay near a motion's solved values, and
 * ask for the values one at a time.
 *
 * Reading a pose is cheap and solving its value is not, so the poses choose
 * where to solve first: where the motion turns, at the pose farthest from the
 * line between the poses of a span's ends, and at the span's quarters. The
 * worst miss splits the span and both halves are judged again (Douglas and
 * Peucker 1973, "Algorithms for the reduction of the number of points required
 * to represent a digitized line").
 *
 * A value can leave the line between two solved ones, as a contact does that
 * closes or opens there. The value changes its direction then, so the solved
 * values around the gap bend. A value that turns once inside a gap leaves the
 * gap's own line by at most half of that bend. One that jumps leaves it by at
 * most the bend, and by at most the distance between the gap's ends. Where
 * the bound and the misses at the gap's ends exceed the tolerance together,
 * the gap's middle is solved. Inside a pose step the span is split at an end
 * that misses instead, and the middle is solved only where the bound alone
 * exceeds the tolerance, down to `finest` of a step. An event that begins and
 * ends inside one gap bends nothing and stays unseen.
 *
 * A key then reaches over as many settled spans as stay within the same
 * tolerance. The earliest spans settle first, and a span's settled neighbour
 * decides how the value bends at their common end, so the keys up to there are
 * final long before the last ones.
 *
 * A span whose poses never change is not solved.
 *
 * A store names a choice by this function's text, so nothing outside the function
 * decides a choice.
 *
 * @param poses One list of numbers per pose, all of one length, in even steps.
 * @param miss How far a value lies from the line between two others.
 * @param tolerance The largest miss that needs no key.
 * @param found Receives each key once nothing can change it, in their order.
 * @returns Asks for the value at a pose, or at a fraction of the way to the
 * next, and ends once every key is found.
 */
export function* chooseMotionKeys<T>(
  poses: readonly Float64Array[],
  miss: (from: T, to: T, share: number, solved: T) => number,
  tolerance: number,
  found: (key: IMotionKey<T>) => void,
): Generator<IMotionKeyAsk, void, T> {
  /**
   * The narrowest gap that is solved again, in pose steps. A value that still
   * jumps there keeps a key on each side of the jump.
   */
  const finest: number = 1 / 16;
  const last: number = poses.length - 1;
  const values: Map<number, T> = new Map();
  /** The solved poses, increasing. */
  const solved: number[] = [];
  /** How fast the value turns at a solved pose, with the neighbours it was read from. */
  const turns: Map<number, readonly [before: number, after: number, rate: number]> =
    new Map();
  /** The judged span, with how far each solved pose lies from its line. */
  let line: { from: number; to: number; misses: Map<number, number> } | undefined;
  /** How far apart the values at a gap's ends are, with the gap's end. */
  const leaps: Map<number, readonly [to: number, distance: number]> = new Map();
  /** The starts of the gaps whose poses never change. */
  const held: Set<number> = new Set();
  /** Cached stillness per integer pose index (0 unknown, 1 moving, 2 still). */
  const stillness: Uint8Array = new Uint8Array(poses.length);
  let split: boolean = false;
  /** The spans still to be judged, the earliest last. */
  const open: IOpenSpan[] = last === 0 ? [] : [{ from: 0, to: last }];
  /** The ends of the settled spans that no key is decided at yet, increasing. */
  const settled: number[] = [];
  /** The last key. */
  let key: number = 0;
  yield* look(0);
  give(0);
  yield* look(last);
  for (let span = open.at(-1); span !== undefined; span = open.at(-1)) {
    const { from, to } = span;
    const at: number | null = yield* settle(span);
    open.pop();
    if (at === null) {
      settled.push(to);
      reach();
      continue;
    }
    split = true;
    open.push({ from: at, to }, { from, to: at });
  }
  if (last !== 0) give(last);

  function give(pose: number): void {
    key = pose;
    found({ pose, value: values.get(pose)! });
    // Nothing looks behind the key but its own bend, which needs one value more.
    const index: number = lowerBound(solved, pose);
    for (const passed of solved.splice(0, Math.max(0, index - 1)))
      values.delete(passed);
  }

  /** Let the last key reach over the settled spans, and give those where it cannot. */
  function reach(): void {
    // The value's bend at the end of a reach needs the span after it.
    while (settled.length > 2 || (settled.length === 2 &&
      settled[1] === last)) {
      const [end, next]: number[] = settled;
      if (judge(key, next!) !== null) give(end!);
      settled.shift();
    }
  }

  /** Solve what a span's line needs, and find the pose that splits the span. */
  function* settle(
    span: IOpenSpan,
  ): Generator<IMotionKeyAsk, number | null, T> {
    const first: readonly number[] | null = firstOf(span);
    if (first === null) {
      held.add(span.from);
      return null;
    }
    for (const pose of first) yield* look(pose);
    for (;;) {
      const at: number | null = judge(span.from, span.to);
      if (at === null || values.has(at)) return at;
      yield* look(at);
    }
  }

  /** Cached initial looks for one open span so ahead() and settle() scan poses once. */
  function firstOf(span: IOpenSpan): readonly number[] | null {
    if (span.first === undefined) span.first = firstLooks(span.from, span.to);
    return span.first;
  }

  /** The poses that a span's line needs first, null if the span is held. */
  function firstLooks(from: number, to: number): readonly number[] | null {
    if (to - from < 2) return [];
    const turning: number | null = farthest(from, to);
    return turning === null
      ? null
      : [
          turning,
          ...[1, 2, 3].map(
            (k: number): number => from + Math.round((k * (to - from)) / 4),
          ),
        ];
  }

  /**
   * List the poses that the choice needs or may need after the asked one.
   *
   * Every open span looks at its own poses first. A span that was split
   * follows its value closely, so its other poses are likely asked too.
   */
  function* ahead(): Generator<number, void> {
    if (!values.has(last)) yield last;
    for (let i: number = open.length - 1; i >= 0; --i)
      for (const pose of firstOf(open[i]!) ?? [])
        if (!values.has(pose)) yield pose;
    if (!split) return;
    for (let i: number = open.length - 1; i >= 0; --i) {
      const span: IOpenSpan = open[i]!;
      if (firstOf(span) === null) continue;
      for (let pose: number = Math.floor(span.from) + 1; pose < span.to; ++pose)
        if (!values.has(pose) && !still(pose)) yield pose;
    }
  }

  /** Whether the motion holds a pose before and after it. */
  function still(at: number): boolean {
    const cached: number = stillness[at]!;
    if (cached !== 0) return cached === 2;
    const pose: Float64Array = poses[at]!;
    const prev: Float64Array = poses[at - 1]!;
    const next: Float64Array = poses[at + 1]!;
    let same: boolean = true;
    for (let i: number = 0; i < pose.length; ++i) {
      if (prev[i] !== pose[i] || next[i] !== pose[i]) {
        same = false;
        break;
      }
    }
    stillness[at] = same ? 2 : 1;
    return same;
  }

  /**
   * Judge a span's line by the solved values.
   *
   * @returns Null when the value stays near the line, the solved pose that
   * splits the span, or the unsolved one that decides.
   */
  function judge(from: number, to: number): number | null {
    const low: number = lowerBound(solved, from);
    const high: number = lowerBound(solved, to);
    if (line === undefined || line.from !== from || line.to !== to)
      line = { from, to, misses: new Map([[from, 0], [to, 0]]) };
    const known: Map<number, number> = line.misses;
    const misses: number[] = [];
    let worst: number = tolerance;
    let found: number | null = null;
    for (let i: number = low; i <= high; ++i) {
      const pose: number = solved[i]!;
      let off: number | undefined = known.get(pose);
      if (off === undefined) {
        off = miss(
          values.get(from)!,
          values.get(to)!,
          (pose - from) / (to - from),
          values.get(pose)!,
        );
        known.set(pose, off);
      }
      misses.push(off);
      if (off <= worst) continue;
      worst = off;
      found = pose;
    }
    if (found !== null) return found;
    for (let i: number = low; i < high; ++i) {
      const a: number = solved[i]!;
      const b: number = solved[i + 1]!;
      if (b - a <= finest || held.has(a)) continue;
      const off: number = Math.max(misses[i - low]!, misses[i + 1 - low]!);
      const bent: number = Math.max(bend(i, b - a), bend(i + 1, b - a));
      if (off + bent <= worst) continue;
      const inner: number = Math.max(bent / 2, Math.min(bent, leap(a, b)));
      if (off + inner <= worst) continue;
      if (b - a <= 1 && inner <= tolerance)
        return misses[i - low]! > misses[i + 1 - low]! ? a : b;
      worst = off + inner;
      found = (a + b) / 2;
    }
    return found;
  }

  /** How far apart the values at two neighbouring solved poses are. */
  function leap(from: number, to: number): number {
    const known = leaps.get(from);
    if (known !== undefined && known[0] === to) return known[1];
    const value: T = values.get(from)!;
    const distance: number = miss(value, value, 0, values.get(to)!);
    leaps.set(from, [to, distance]);
    return distance;
  }

  /** How far a value turns from its direction at a solved pose, over a width. */
  function bend(at: number, width: number): number {
    const before: number | undefined = solved[at - 1];
    const pose: number = solved[at]!;
    const after: number | undefined = solved[at + 1];
    if (before === undefined || after === undefined) return 0;
    const known = turns.get(pose);
    if (known !== undefined && known[0] === before && known[1] === after)
      return width * known[2];
    const share: number = (pose - before) / (after - before);
    const rate: number =
      miss(values.get(before)!, values.get(after)!, share, values.get(pose)!) /
      (share * (after - pose));
    turns.set(pose, [before, after, rate]);
    return width * rate;
  }

  /** Ask for a pose once. */
  function* look(pose: number): Generator<IMotionKeyAsk, void, T> {
    if (values.has(pose)) return;
    values.set(pose, yield { pose, ahead });
    solved.splice(upperBound(solved, pose), 0, pose);
  }

  /** The pose farthest from the line between two others, null if all are equal. */
  function farthest(from: number, to: number): number | null {
    const a: Float64Array = poses[Math.floor(from)]!;
    const b: Float64Array = poses[Math.ceil(to)]!;
    let equal: boolean = true;
    let found: number = Math.floor((from + to) / 2);
    let most: number = 0;
    for (let i: number = 0; equal && i < a.length; ++i) equal = a[i] === b[i];
    for (let at: number = Math.floor(from) + 1; at < to; ++at) {
      const pose: Float64Array = poses[at]!;
      const share: number = (at - from) / (to - from);
      for (let i: number = 0; i < pose.length; ++i) {
        const off: number = Math.abs(
          pose[i]! - a[i]! - share * (b[i]! - a[i]!),
        );
        if (off > most) {
          most = off;
          found = at;
        }
      }
    }
    return equal && most === 0 ? null : found;
  }
}

interface IOpenSpan {
  readonly from: number;
  readonly to: number;
  first?: readonly number[] | null;
}

function lowerBound(values: readonly number[], target: number): number {
  let lo: number = 0;
  let hi: number = values.length;
  while (lo < hi) {
    const mid: number = (lo + hi) >>> 1;
    if (values[mid]! < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function upperBound(values: readonly number[], target: number): number {
  let lo: number = 0;
  let hi: number = values.length;
  while (lo < hi) {
    const mid: number = (lo + hi) >>> 1;
    if (values[mid]! <= target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
