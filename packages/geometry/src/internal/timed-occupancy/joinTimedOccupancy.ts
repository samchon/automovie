import type {
  IAutoMovieConstraintError,
  IAutoMovieConstraintViolation,
  IAutoMovieResult,
  IAutoMovieTimedOccupancy,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { violation } from "../validation-diagnostics/violation";
import { foldConstraintFindings } from "../validation-shared/foldConstraintFindings";
import { sweepOccupiedBoxes } from "./sweepOccupiedBoxes";

/**
 * The pairs of items whose closed intervals and closed boxes both meet.
 *
 * A port of the single-list `sort_and_sweep` of Scalable-CCD (Apache-2.0;
 * github.com/Continuous-Collision-Detection/Scalable-CCD, commit
 * cd2b9292ea997707741b734740bf482246de8204,
 * `src/scalable_ccd/broad_phase/sort_and_sweep.cpp`), with time as the sort
 * axis. Items are sorted by `start` (`SortBoxes`). For each item `a`, the
 * sweep (`batched_sweep`) visits the later items `b` in order and stops at the
 * first whose start is after `a`'s end (`a.max < b.min`); every visited pair
 * is compared by `AABB::intersects` of `aabb.cpp`, closed (`<=`) on time and
 * on each axis of space. Equal starts are ordered by id so the order is
 * fixed; the pairs found and both counts do not depend on it.
 *
 * A group with many coexisting pairs goes to `sweepOccupiedBoxes`, which
 * compares the boxes of fewer pairs. `tested` counts all pairs that share a
 * time in either case, so it does not depend on the way that was taken.
 *
 * An item that repeats an earlier id, ends before it starts or has an inverted
 * box is told and left out, and the others are joined.
 *
 * @reference [Scalable-CCD](https://github.com/Continuous-Collision-Detection/Scalable-CCD):
 * the sort and sweep over one list
 */
export function joinTimedOccupancy(
  items: readonly IAutoMovieTimedOccupancy.IItem[],
): IAutoMovieResult<
  IAutoMovieTimedOccupancy.IResult,
  IAutoMovieConstraintError
> {
  const { sound, violations } = readItems(items);
  const sorted: IAutoMovieTimedOccupancy.IItem[] = sound.sort(
    (
      a: IAutoMovieTimedOccupancy.IItem,
      b: IAutoMovieTimedOccupancy.IItem,
    ): number =>
      a.start - b.start || compareCodeUnits(a.id, b.id),
  );
  const pairs: IAutoMovieTimedOccupancy.IPair[] = [];
  let tested: number = 0;
  function visit(
    a: IAutoMovieTimedOccupancy.IItem,
    b: IAutoMovieTimedOccupancy.IItem,
  ): void {
    if (!intersects(a, b)) return;
    const forward: boolean = compareCodeUnits(a.id, b.id) < 0;
    pairs.push({
      a: forward ? a.id : b.id,
      b: forward ? b.id : a.id,
      start: Math.max(a.start, b.start),
      end: Math.min(a.end, b.end),
    });
  }
  for (let first: number = 0; first < sorted.length;) {
    let end: number = sorted[first]!.end;
    let last: number = first + 1;
    while (last < sorted.length && sorted[last]!.start <= end) {
      end = Math.max(end, sorted[last]!.end);
      ++last;
    }
    const count: number = last - first;
    if (count === 1) {
      first = last;
      continue;
    }
    const depth: number = 32 - Math.clz32(count - 1);
    const budget: number = count * (depth + 1);
    // Small groups cannot exceed the direct sweep budget even if all meet.
    if (count - 1 <= 2 * (depth + 1)) {
      tested += sweepTime(first, last);
      first = last;
      continue;
    }
    let overlap: number = 0;
    for (let i: number = first; i + 1 < last; ++i) {
      const stop: number = sorted[i]!.end;
      if (stop < sorted[i + 1]!.start) continue;
      if (stop >= sorted[last - 1]!.start) {
        overlap += last - i - 1;
        continue;
      }
      let low: number = i + 1;
      let high: number = last - 1;
      while (low + 1 < high) {
        const mid: number = Math.floor((low + high) / 2);
        if (sorted[mid]!.start <= stop) low = mid;
        else high = mid;
      }
      overlap += low - i;
    }
    tested += overlap;
    if (overlap <= budget || !sweepOccupiedBoxes(sorted.slice(first, last), visit, overlap))
      sweepTime(first, last);
    first = last;
  }

  function sweepTime(first: number, last: number): number {
    let visits: number = 0;
    for (let i: number = first; i + 1 < last; ++i) {
      const a: IAutoMovieTimedOccupancy.IItem = sorted[i]!;
      for (let j: number = i + 1; j < last; ++j) {
        const b: IAutoMovieTimedOccupancy.IItem = sorted[j]!;
        if (a.end < b.start) break;
        ++visits;
        visit(a, b);
      }
    }
    return visits;
  }
  pairs.sort(
    (
      x: IAutoMovieTimedOccupancy.IPair,
      y: IAutoMovieTimedOccupancy.IPair,
    ): number =>
      compareCodeUnits(x.a, y.a) || compareCodeUnits(x.b, y.b),
  );
  const all: number = sorted.length < 2
    ? 0
    : (sorted.length * (sorted.length - 1)) / 2;
  const value: IAutoMovieTimedOccupancy.IResult = {
    pairs,
    counts: { tested, skipped: all - tested },
  };
  const { errors } = foldConstraintFindings(violations);
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/** `AABB::intersects`: closed overlap on time and on every axis of space. */
function intersects(
  a: IAutoMovieTimedOccupancy.IItem,
  b: IAutoMovieTimedOccupancy.IItem,
): boolean {
  return (
    a.start <= b.end &&
    b.start <= a.end &&
    a.bounds.min.x <= b.bounds.max.x &&
    b.bounds.min.x <= a.bounds.max.x &&
    a.bounds.min.y <= b.bounds.max.y &&
    b.bounds.min.y <= a.bounds.max.y &&
    a.bounds.min.z <= b.bounds.max.z &&
    b.bounds.min.z <= a.bounds.max.z
  );
}

/** The items that can be joined, and what is wrong with the others. */
function readItems(items: readonly IAutoMovieTimedOccupancy.IItem[]): {
  sound: IAutoMovieTimedOccupancy.IItem[];
  violations: readonly IAutoMovieConstraintViolation[];
} {
  const ids: Set<string> = new Set();
  const sound: IAutoMovieTimedOccupancy.IItem[] = [];
  const violations: IAutoMovieConstraintViolation[] = [];
  for (const [index, item] of items.entries()) {
    const { id, start, end, bounds }: IAutoMovieTimedOccupancy.IItem = item;
    const before: number = violations.length;
    const path: string = `$input[${index}]`;
    if (ids.has(id))
      violations.push(
        violation("type", `${path}.id`, `Item id "${id}" must be unique; the later item is left out`, id),
      );
    ids.add(id);
    const ordered: boolean = start <= end;
    if (ordered === false)
      violations.push(
        violation("range", `${path}.end`, `Item "${id}" must end at ${start} s or later, not at ${end} s; it is left out`, end),
      );
    const { min, max }: { min: IAutoMovieVector3; max: IAutoMovieVector3 } =
      bounds;
    for (const axis of ["x", "y", "z"] as const) {
      if (min[axis] <= max[axis]) continue;
      violations.push(
        violation(
          "range",
          `${path}.bounds.max.${axis}`,
          `The box of item "${id}" must reach min.${axis} = ${min[axis]} or beyond, not ${max[axis]}; the item is left out`,
          max[axis],
        ),
      );
    }
    if (violations.length === before) sound.push(item);
  }
  return { sound, violations };
}
