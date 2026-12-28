import { adjacentFloat64 } from "../binary64/binary64Operations";
import { binary64TimeGrid } from "../exact-polynomials/solveUnitPolynomialRoots";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import type { ISurfaceGapWorkspace } from "../surface-gap/ISurfaceGapWorkspace";
import type { ITravelEntry } from "./ITravelEntry";
import type { ITraveller } from "./ITraveller";
import { clearClosely } from "./clearClosely";
import { clearSurfaceSpan } from "./clearSurfaceSpan";
import { clearTravel } from "./clearTravel";
import { relativeSpeed } from "./relativeSpeed";
import { surfaceInterval } from "./surfaceInterval";

/**
 * Follow both surfaces through a common pace. What a direction between them
 * proves apart is passed first, so their exact gap decides only at the
 * margin. Each safe step consumes only the distance above the margin. Bisect unresolved spans in time
 * order and leave a finding if the first entry cannot be isolated.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl/blob/master/include/fcl/narrowphase/detail/traversal/distance/shape_conservative_advancement_traversal_node-inl.h)
 *   conservative advancement by the sum of both motion bounds.
 * @reference [Tight Inclusion](https://github.com/Continuous-Collision-Detection/Tight-Inclusion/blob/main/src/tight_inclusion/interval_root_finder.cpp)
 *   chronological refinement of undecided intervals.
 */
export function surfaceEntry(
  first: ITraveller,
  own: ITraveller.ISolid,
  second: ITraveller,
  other: ITraveller.ISolid,
  start: number,
  end: number,
  margin: number,
  work: ISurfaceGapWorkspace,
  out: ISurfaceGap,
): ITravelEntry | null {
  const read = (time: number): ReturnType<typeof surfaceInterval> =>
    surfaceInterval(first, own, second, other, time, margin, work, out);
  // Binary64 goes on wherever an exact step has left the margin behind.
  const clear = (low: number, high: number): number => {
    let at: number = low;
    for (let look: number = 0; at < high && look < WORD; ++look) {
      const far: number = clearTravel(first, own, second, other, at, high, margin, work, out);
      at = far < high ? clearClosely(first, own, second, other, far, high, margin, work, out) : far;
      if (at === far) break;
    }
    return at;
  };
  const grid: ReturnType<typeof binary64TimeGrid> = binary64TimeGrid();
  const pending: number[] = [];
  let triedChord: boolean = false;
  let from: number = clear(start, end);
  if (from === end && start < end) return null;
  let to: number = end;
  let [lower, hit, isMargin] = read(from);
  if (hit !== null) return { low: from, high: from, time: from, gap: hit };
  const speed: number = from === to ? 0 : relativeSpeed(first, own, second, other, start);
  if (speed === 0)
    return lower >= margin ? null : { low: from, high: to, time: null };
  // A single binary64 bracket needs at most 64 subdivisions. Limit the
  // number of independently ambiguous branches to the same word width.
  for (let probes: number = 0; probes < WORD * WORD; ++probes) {
    if (from === to) {
      const next: number | undefined = pending.pop();
      if (next === undefined) return lower >= margin || from > start ? null : { low: from, high: to, time: null };
      to = next;
    }
    // What led to a later second has proven it apart, even where its own
    // reading rounds to the margin.
    if (lower < margin && from === start) return unresolved(from, to, isMargin);
    const excess: number = lower > margin ? adjacentFloat64(lower - margin, false) : 0;
    if (excess > 0 && speed < Infinity) {
      const step: number = excess / speed;
      // A nearly parallel pass can need arbitrarily many short steps.
      // In translation the relative chord encloses the whole sweep
      // without angular slack. Try it once before spending a word of steps.
      if (!triedChord && pending.length === 0 && step * WORD < to - from) {
        triedChord = true;
        if (first.angularSpeed(from) === 0 && second.angularSpeed(from) === 0 &&
            clearSurfaceSpan(first, own, second, other, from, to, margin)) return null;
      }
      if (step > 0 && step < Infinity) {
        const sum: number = from + adjacentFloat64(step, false);
        const next: number = sum === Infinity ? Number.MAX_VALUE :
          sum === -Number.MAX_VALUE ? from : adjacentFloat64(sum, false);
        if (next > from) {
          // The step can end far from the margin again, or with the pace,
          // whose end the next pace reads as its begin.
          const reached: number = Math.min(to, next);
          const past: number = clear(reached, end);
          if (past === end) return null;
          const before: number = past > reached ? past : from;
          from = past;
          while (from > to) to = pending.pop()!;
          [lower, hit, isMargin] = read(from);
          if (hit !== null) {
            // If rounded poses straddle the margin even at the end of
            // a safe step, certify the prefix up to the preceding tick.
            const previous: number = adjacentFloat64(from, false);
            if (previous > before &&
                !clearSurfaceSpan(first, own, second, other, before, previous, margin))
              return unresolved(before, from);
            return { low: previous, high: from, time: from, gap: hit };
          }
          continue;
        }
      }
    }
    const left: bigint = grid.index(from);
    const right: bigint = grid.index(to);
    if (right - left > 1n) {
      // A departing equality has no positive advancement distance. The
      // entire chord can still certify the rest of this span at once.
      if (lower === margin && clearSurfaceSpan(first, own, second, other, from, to, margin)) {
        if (pending.length === 0) return null;
        from = to;
        [lower, hit, isMargin] = read(from);
        if (hit !== null) return unresolved(from, to);
        continue;
      }
      pending.push(to);
      to = grid.time((left + right) >> 1n);
      continue;
    }
    const [last, witness, isLastMargin] = read(to);
    if (witness !== null)
      return { low: from, high: to, time: to, gap: witness };
    // The two endpoint cones can cover the last gap even when neither
    // endpoint alone can certify it.
    const travel: number = up(speed * up(to - from));
    const lastExcess: number = last > margin ? adjacentFloat64(last - margin, false) : 0;
    const combined: number = excess + lastExcess;
    if (lower >= margin && last >= margin &&
        ((travel < Infinity && (combined === Infinity || adjacentFloat64(combined, false) >= travel)) ||
        clearSurfaceSpan(first, own, second, other, from, to, margin))) {
      lower = last;
      from = to;
      continue;
    }
    return unresolved(from, to, isMargin || isLastMargin);
  }
  return unresolved(from, to);

  /**
   * Keep a readable value after an open interval without certifying its prefix.
   *
   * A slow approach rounds to the margin for some ticks before a gap below it can be told. Contact then begins at
   * the first of them to the last digit, so the next readable tick is its witness and nothing is left open.
   */
  function unresolved(low: number, high: number, isMargin: boolean = false): ITravelEntry {
    const begin: bigint = grid.index(low);
    const stop: bigint = grid.index(end);
    if (isMargin) for (let step: bigint = 1n; ; step *= 2n) {
      const tick: bigint = begin + step < stop ? begin + step : stop;
      const [, found] = read(grid.time(tick));
      if (found !== null) {
        const [time, gap] = firstReadable(begin + step / 2n, tick, found);
        return { low, high: time, time, gap };
      }
      if (tick === stop) break;
    }
    // Revisit the entire remaining pace, including siblings still on
    // the stack. Give each level an earlier-first pass, so one span
    // with an uncertain surface cannot consume every later probe.
    const spans: [number, number][] = [[low, end]];
    let before: number = low;
    let time: number = end;
    let gap: number | null = read(end)[1];
    for (let i: number = 0; i < spans.length && i < WORD * WORD; ++i) {
      const [earliest, right] = spans[i]!;
      if (earliest >= time) continue;
      const left: number = clear(earliest, right);
      if (left >= Math.min(right, time)) continue;
      let middle: number = left / 2 + right / 2;
      if (!(middle > left && middle < right)) {
        const startTick: bigint = grid.index(left);
        const endTick: bigint = grid.index(right);
        if (endTick - startTick <= 1n) continue;
        middle = grid.time((startTick + endTick) >> 1n);
      }
      const [bound, found] = read(middle);
      if (found !== null) {
        before = left;
        time = middle;
        gap = found;
        spans.push([left, middle]);
        continue;
      }
      const available: number = bound > margin ? adjacentFloat64(bound - margin, false) : 0;
      if (available < up(speed * up(middle - left))) spans.push([left, middle]);
      if (middle < time && available < up(speed * up(right - middle))) spans.push([middle, right]);
    }
    // If the budget ran out, the outstanding spans may extend beyond
    // the original open interval. Report the full unproved prefix.
    const unfinished: boolean = spans.length > WORD * WORD;
    if (gap === null) return { low, high: unfinished ? end : high, time: null };
    const [witness, value] = firstReadable(grid.index(before), grid.index(time), gap);
    return { low, high: unfinished ? witness : high, time: witness, gap: value, unresolved: true };
  }

  /** Bisect the ticks from one without a strict gap to one with it. */
  function firstReadable(left: bigint, right: bigint, gap: number): readonly [time: number, gap: number] {
    while (right - left > 1n) {
      const at: bigint = (left + right) >> 1n;
      const [, trial] = read(grid.time(at));
      if (trial === null) left = at;
      else {
        gap = trial;
        right = at;
      }
    }
    return [grid.time(right), gap];
  }

  function up(x: number): number {
    return x >= Number.MAX_VALUE ? Infinity : adjacentFloat64(x, true);
  }
}

/** Bits in the ordered binary64 time coordinate. */
const WORD: number = 64;
