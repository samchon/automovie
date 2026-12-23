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
 * exceeds the tolerance, down to `FINEST` of a step. An event that begins and
 * ends inside one gap bends nothing and stays unseen.
 *
 * Every solved value is known at the end, so each key then reaches over as many
 * spans as stay within the same tolerance.
 *
 * A span whose poses never change is not solved.
 *
 * @param poses One list of numbers per pose, all of one length, in even steps.
 * @param miss How far a value lies from the line between two others.
 * @param tolerance The largest miss that needs no key.
 * @returns Asks for the value at a pose, or at a fraction of the way to the
 * next, and ends with the poses that hold keys, increasing, and their values.
 */
export function* chooseMotionKeys<T>(
  poses: readonly Float64Array[],
  miss: (from: T, to: T, share: number, solved: T) => number,
  tolerance: number,
): Generator<IMotionKeyAsk, { readonly pose: number; readonly value: T }[], T> {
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
  const ends: Set<number> = new Set([0, last]);
  /** The spans still to be judged, the earliest last. */
  const open: [number, number][] = last === 0 ? [] : [[0, last]];
  yield* look(0);
  yield* look(last);
  for (let span = open.at(-1); span !== undefined; span = open.at(-1)) {
    const [from, to] = span;
    const at: number | null = yield* settle(from, to);
    open.pop();
    if (at === null) continue;
    ends.add(at);
    open.push([at, to], [from, at]);
  }
  const spans: number[] = [...ends].sort((a: number, b: number): number => a - b);
  const keys: number[] = [0];
  for (let i: number = 1; i < spans.length; ++i)
    if (i + 1 === spans.length || judge(keys.at(-1)!, spans[i + 1]!) !== null)
      keys.push(spans[i]!);
  return keys.map((pose: number) => ({ pose, value: values.get(pose)! }));

  /** Solve what a span's line needs, and find the pose that splits the span. */
  function* settle(from: number, to: number): Generator<IMotionKeyAsk, number | null, T> {
    const first: readonly number[] | null = firstLooks(from, to);
    if (first === null) {
      held.add(from);
      return null;
    }
    for (const pose of first) yield* look(pose);
    for (;;) {
      const at: number | null = judge(from, to);
      if (at === null || values.has(at)) return at;
      yield* look(at);
    }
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
      for (const pose of firstLooks(...open[i]!) ?? [])
        if (!values.has(pose)) yield pose;
    if (ends.size === 2) return;
    for (let i: number = open.length - 1; i >= 0; --i) {
      const [from, to] = open[i]!;
      if (firstLooks(from, to) === null) continue;
      for (let pose: number = Math.floor(from) + 1; pose < to; ++pose)
        if (!values.has(pose) && !still(pose)) yield pose;
    }
  }

  /** Whether the motion holds a pose before and after it. */
  function still(at: number): boolean {
    const pose: Float64Array = poses[at]!;
    return [poses[at - 1]!, poses[at + 1]!].every((other: Float64Array): boolean =>
      other.every((x: number, i: number): boolean => x === pose[i]),
    );
  }

  /**
   * Judge a span's line by the solved values.
   *
   * @returns Null when the value stays near the line, the solved pose that
   * splits the span, or the unsolved one that decides.
   */
  function judge(from: number, to: number): number | null {
    const low: number = solved.indexOf(from);
    const high: number = solved.indexOf(to);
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
      if (b - a <= FINEST || held.has(a)) continue;
      const off: number = Math.max(misses[i - low]!, misses[i + 1 - low]!);
      const bent: number = Math.max(bend(i, b - a), bend(i + 1, b - a));
      if (off + bent <= worst) continue;
      const inner: number = Math.max(
        bent / 2,
        Math.min(bent, leap(a, b)),
      );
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
    const next: number = solved.findIndex((one: number): boolean => one > pose);
    solved.splice(next === -1 ? solved.length : next, 0, pose);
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
        const off: number = Math.abs(pose[i]! - a[i]! - share * (b[i]! - a[i]!));
        if (off > most) {
          most = off;
          found = at;
        }
      }
    }
    return equal && most === 0 ? null : found;
  }
}

/**
 * The narrowest gap that is solved again, in pose steps. A value that still
 * jumps there keeps a key on each side of the jump.
 */
const FINEST: number = 1 / 16;
