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
 * values around the gap bend. They only suggest how far the value leaves the
 * gap's own line. A value that turns once inside a gap bends the same way at both
 * ends and leaves the line by at most half of the bend. Opposite bends need two
 * turns or a jump, which can reach the whole bend, and so can one turn beside
 * an end of the motion, where one of the bends is unknown. The distance between
 * the gap's ends counts too, up to the bend, as a jump can cross it at once. Ends
 * of one value do not show that distance, so the whole bend counts there.
 * Where the estimate and the misses at the gap's ends exceed the tolerance
 * together, the gap's middle is solved. Inside a pose step the span is split at
 * an end that misses instead, and the middle is solved only where the estimate
 * alone exceeds the tolerance, down to `finest` of a step.
 *
 * An event that begins and ends inside one gap bends nothing. The cheap
 * `signals` tell of it. Where one of them leaves the range of its values at both
 * ends of a gap, its farthest pose is solved, so every rise and dip that the
 * signals show at a pose is met. When the guiding poses are constant, the
 * signals also guide the first looks. An event between pictures can stay unseen.
 *
 * Only a `bound` proves a line. The distance from a line between keys to a gap's
 * own line is greatest at an end of the gap, because `miss` is a norm. That
 * distance and the gap's bound together limit the miss over the whole gap. A
 * gap that they keep within the tolerance needs no estimate and no signal.
 * A gap that fits its own line but not the longer one can keep the solved
 * endpoint with the greater miss. A larger finite bound prompts bisection.
 * Inside one pose step, continue while the bound decreases, down to `finest`.
 * A stalled bound leaves the estimate to decide where to look. Only a proof
 * over every gap certifies the line.
 *
 * A key then reaches over as many settled spans as stay within the same
 * tolerance. The earliest spans settle first, and a span's settled neighbour
 * decides how the value bends at their common end, so the keys up to there are
 * final long before the last ones.
 *
 * A span with constant poses and signals needs no initial interior solves.
 * Without a sufficient bound this shortcut leaves its line unproved.
 *
 * A store names a choice by this function's text, so nothing outside the function
 * decides a choice.
 *
 * @param poses One list of numbers per pose, all of one length, in even steps.
 * @param miss How far a value lies from the line between two others, as a norm of
 * the difference.
 * @param tolerance The largest miss that needs no key.
 * @param found Receives each key once nothing can change it, in their order.
 * @param signals One list of numbers per pose, all of one length, that rise or dip
 * where the value may leave its line, and stay exactly equal where nothing happens.
 * @param bound The most that the value can miss the line between its own values at
 * two poses anywhere between them, as proved without solving, with the rounding of
 * `solve` and `miss`. Infinity where nothing useful is proved. It is asked only for two
 * poses whose values are solved.
 * @returns Asks for the value at a pose, or at a fraction of the way to the
 * next, and ends once every key is found.
 */
export function* chooseMotionKeys<T>(
  poses: readonly Float64Array[],
  miss: (from: T, to: T, share: number, solved: T) => number,
  tolerance: number,
  found: (key: IMotionKey<T>) => void,
  signals?: readonly Float64Array[],
  bound?: (from: number, to: number) => number,
): Generator<IMotionKeyAsk, void, T> {
  /**
   * The narrowest gap that is solved again, in pose steps. A value that still
   * jumps there keeps a key on each side of the jump.
   */
  const finest: number = 1 / 16;
  const last: number = poses.length - 1;
  if (last < 0) return;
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
  /** How far the turns at a gap's ends oppose each other, with the poses they were read from. */
  const opposed: Map<
    number,
    readonly [before: number, to: number, after: number, share: number]
  > = new Map();
  /** The last bound on each gap, or on its parent until this gap is checked. */
  const limits: Map<number, IGapBound> = new Map();
  /** Whether the line that was accepted last is proved. */
  let proved: boolean = false;
  /** The starts of the gaps whose poses never change. */
  const held: Set<number> = new Set();
  /** The gaps in which no signal rises or dips, from start to end. */
  const quiet: Map<number, number> = new Map();
  /** Cached stillness per integer pose index (0 unknown, 1 moving, 2 still). */
  const stillness: Uint8Array = new Uint8Array(poses.length);
  let split: boolean = false;
  /** The spans still to be judged, the earliest last. */
  const open: IOpenSpan[] = last === 0 ? [] : [{ from: 0, to: last }];
  /**
   * The settled spans whose ends no key is decided at yet, increasing. The last
   * key reaches to the end of the first.
   */
  const settled: ISettledSpan[] = [];
  /** The last key. */
  let key: number = 0;
  yield* look(0);
  give(0, true);
  yield* look(last);
  for (let span = open.at(-1); span !== undefined; span = open.at(-1)) {
    const { from, to } = span;
    const at: number | null = yield* settle(span);
    open.pop();
    if (at === null) {
      settled.push({ to, proved });
      reach();
      continue;
    }
    split = true;
    open.push({ from: at, to }, { from, to: at });
  }
  if (last !== 0) give(last, settled[0]!.proved);

  function give(pose: number, certified: boolean): void {
    key = pose;
    found({ pose, value: values.get(pose)!, certified });
    // Nothing looks behind the key but its own bend, which needs one value more.
    const index: number = lowerBound(pose);
    for (const passed of solved.splice(0, Math.max(0, index - 1)))
      values.delete(passed);
  }

  /** Let the last key reach over the settled spans, and give those where it cannot. */
  function reach(): void {
    // The value's bend at the end of a reach needs the span after it.
    while (settled.length > 2 || (settled.length === 2 &&
      settled[1]!.to === last)) {
      const [end, next]: ISettledSpan[] = settled;
      if (judge(key, next!.to) === null) next!.proved = proved;
      else give(end!.to, end!.proved);
      settled.shift();
    }
  }

  /** Solve what a span's line needs, and find the pose that splits the span. */
  function* settle(
    span: IOpenSpan,
  ): Generator<IMotionKeyAsk, number | null, T> {
    // Both ends have been solved. A proof across the whole gap makes even
    // the first looks unnecessary. Preserve measured misses after a split.
    const empty: boolean = lowerBound(span.to) === lowerBound(span.from) + 1;
    if (empty && bound !== undefined && covers(0, limit(span.from, span.to)!.most)) {
      proved = true;
      return null;
    }
    const first: readonly number[] | null = firstOf(span);
    if (first === null && empty) {
      held.add(span.from);
      proved = false;
      return null;
    }
    if (first !== null) for (const pose of first) yield* look(pose);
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
    // A signal can be driven by a coordinate absent from the guiding poses.
    const turning: number | null = farthest(from, to, poses) ??
      (signals === undefined ? null : farthest(from, to, signals));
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
    for (let i: number = open.length - 1; i >= 0; --i) {
      const span: IOpenSpan = open[i]!;
      // Wait for settle to check the endpoint bound before speculating.
      if (bound !== undefined && span.first === undefined) continue;
      for (const pose of firstOf(span) ?? [])
        if (!values.has(pose)) yield pose;
    }
    if (!split) return;
    for (let i: number = open.length - 1; i >= 0; --i) {
      const span: IOpenSpan = open[i]!;
      if (bound !== undefined && span.first === undefined) continue;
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
    const low: number = lowerBound(from);
    const high: number = lowerBound(to);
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
    /** The gaps that no bound proves. */
    const unproved: number[] = [];
    for (let i: number = low; i < high; ++i) {
      const a: number = solved[i]!;
      const b: number = solved[i + 1]!;
      const off: number = Math.max(misses[i - low]!, misses[i + 1 - low]!);
      const proof = limit(a, b);
      const most: number = proof?.most ?? Infinity;
      if (covers(off, most)) continue;
      // The gap itself fits. Keep its worse endpoint even at the finest
      // step, or when the rounded sum hides an excess over the tolerance.
      if (most !== Infinity && most <= tolerance)
        return misses[i - low]! > misses[i + 1 - low]! ? a : b;
      unproved.push(i);
      if (b - a <= finest || held.has(a)) continue;
      let inner: number = most;
      if (most === Infinity || (b - a <= 1 && !proof?.shrinking)) {
        const bent: number = Math.max(bend(i, b - a), bend(i + 1, b - a));
        if (off + bent <= worst) continue;
        const apart: number = leap(a, b);
        inner = apart === 0 ? bent : Math.max(bent / 2, Math.min(bent, apart));
        // Only a gap that would settle pays for the comparison of its turns.
        if (off + inner <= worst)
          inner = Math.max(inner, (bent * (1 + opposition(i))) / 2);
      }
      if (off + inner <= worst) continue;
      if (b - a <= 1 && inner <= tolerance)
        return misses[i - low]! > misses[i + 1 - low]! ? a : b;
      worst = off + inner;
      found = (a + b) / 2;
    }
    if (signals !== undefined)
      for (let k: number = 0; found === null && k < unproved.length; ++k) {
        const a: number = solved[unproved[k]!]!;
        if (!held.has(a)) found = hidden(a, solved[unproved[k]! + 1]!, signals);
      }
    proved = unproved.length === 0;
    return found;
  }

  /** Whether the measured miss and the bound fit together, including a rounded tie. */
  function covers(off: number, most: number): boolean {
    if (most === Infinity) return false;
    const sum: number = off + most;
    if (sum !== tolerance) return sum < tolerance;
    // At a tie the larger term is at least half the tolerance, so the
    // subtraction is exact by Sterbenz's lemma.
    return Math.min(off, most) <= tolerance - Math.max(off, most);
  }

  /** A parent's bound only guides subdivision. It cannot prove a child's different chord. */
  function limit(from: number, to: number): IGapBound | undefined {
    if (bound === undefined) return undefined;
    const known = limits.get(from);
    if (known?.from === from && known.to === to) return known;
    const upper: number = bound(from, to);
    const most: number = upper >= 0 ? upper : Infinity;
    const gap = { from, to, most, shrinking: known === undefined || most < known.most };
    limits.set(from, gap);
    return gap;
  }

  /** The pose inside a gap at which a signal leaves its values at both ends, null if none does. */
  function hidden(
    from: number,
    to: number,
    signals: readonly Float64Array[],
  ): number | null {
    if (quiet.get(from) === to) return null;
    // An end between two poses lies in the range of both.
    const ends: readonly Float64Array[] = [
      Math.floor(from), Math.ceil(from), Math.floor(to), Math.ceil(to),
    ].map((at) => signals[at]!);
    for (let i: number = 0; i < ends[0]!.length; ++i) {
      const low: number = Math.min(...ends.map((end) => end[i]!));
      const high: number = Math.max(...ends.map((end) => end[i]!));
      let most: number = 0;
      let found: number | null = null;
      for (let at: number = Math.floor(from) + 1; at < to; ++at) {
        const value: number = signals[at]![i]!;
        const off: number = Math.max(low - value, value - high);
        if (off <= most) continue;
        most = off;
        found = at;
      }
      if (found !== null) return found;
    }
    quiet.set(from, to);
    return null;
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

  /**
   * How far the turns at the ends of a gap oppose each other, from 0 for turns
   * of one direction to 1 for opposite ones.
   *
   * The miss of the gap's start from the line between the poses around the gap
   * adds both turns up, each weighed by its distance to the later pose. What the
   * sum lacks of the two lengths is their opposition. A turn that is unknown or
   * zero has no direction and counts as opposite.
   */
  function opposition(at: number): number {
    const before: number | undefined = solved[at - 1];
    const from: number = solved[at]!;
    const to: number = solved[at + 1]!;
    const after: number | undefined = solved[at + 2];
    if (before === undefined || after === undefined) return 1;
    const known = opposed.get(from);
    if (known !== undefined && known[0] === before && known[1] === to && known[2] === after)
      return known[3];
    const near: number = bend(at, after - from);
    const far: number = bend(at + 1, after - to);
    const less: number = Math.min(near, far);
    const share: number = (from - before) / (after - before);
    const sum: number =
      miss(values.get(before)!, values.get(after)!, share, values.get(from)!) / share;
    // Rounding can leave the sum a little outside of what two lengths allow.
    const opposite: number = less === 0
      ? 1
      : Math.min(1, Math.max(0, (near + far - sum) / (2 * less)));
    opposed.set(from, [before, to, after, opposite]);
    return opposite;
  }

  /** Ask for a pose once. */
  function* look(pose: number): Generator<IMotionKeyAsk, void, T> {
    if (values.has(pose)) return;
    values.set(pose, yield { pose, ahead });
    // The pose is new, so none of the solved ones equals it.
    const index: number = lowerBound(pose);
    if (bound !== undefined && index > 0 && index < solved.length) {
      const parent = limits.get(solved[index - 1]!);
      if (parent && parent.most !== Infinity) limits.set(pose, parent);
    }
    solved.splice(index, 0, pose);
  }

  /** The pose farthest from the line between two others, null if all are equal. */
  function farthest(from: number, to: number, samples: readonly Float64Array[]): number | null {
    const a: Float64Array = samples[Math.floor(from)]!;
    const b: Float64Array = samples[Math.ceil(to)]!;
    let equal: boolean = true;
    let found: number = Math.floor((from + to) / 2);
    let most: number = 0;
    for (let i: number = 0; equal && i < a.length; ++i) equal = a[i] === b[i];
    for (let at: number = Math.floor(from) + 1; at < to; ++at) {
      const pose: Float64Array = samples[at]!;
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

  /** The index of the first solved pose at or behind another one. */
  function lowerBound(target: number): number {
    let lo: number = 0;
    let hi: number = solved.length;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (solved[mid]! < target) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
}

interface IGapBound {
  readonly from: number;
  readonly to: number;
  readonly most: number;
  readonly shrinking: boolean;
}

interface IOpenSpan {
  readonly from: number;
  readonly to: number;
  first?: readonly number[] | null;
}

interface ISettledSpan {
  readonly to: number;

  /** Whether the line to this end is proved, from the last key for the first span and from the span's start for the others. */
  proved: boolean;
}
