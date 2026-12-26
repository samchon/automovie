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
  for (let i: number = 0; i < sorted.length; ++i) {
    const a: IAutoMovieTimedOccupancy.IItem = sorted[i]!;
    for (let j: number = i + 1; j < sorted.length; ++j) {
      const b: IAutoMovieTimedOccupancy.IItem = sorted[j]!;
      if (a.end < b.start) break;
      ++tested;
      if (!intersects(a, b)) continue;
      const [low, high] = compareCodeUnits(a.id, b.id) < 0 ? [a, b] : [b, a];
      pairs.push({
        a: low.id,
        b: high.id,
        start: Math.max(a.start, b.start),
        end: Math.min(a.end, b.end),
      });
    }
  }
  pairs.sort(
    (
      x: IAutoMovieTimedOccupancy.IPair,
      y: IAutoMovieTimedOccupancy.IPair,
    ): number =>
      compareCodeUnits(x.a, y.a) || compareCodeUnits(x.b, y.b),
  );
  const all: number = sorted.length < 2 ? 0 : (sorted.length * (sorted.length - 1)) / 2;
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
    if (!(Number.isFinite(start) && Number.isFinite(end) && start <= end))
      violations.push(
        violation("range", `${path}.end`, `Item "${id}" must end at ${start} s or later, not at ${end} s; it is left out`, end),
      );
    const { min, max }: { min: IAutoMovieVector3; max: IAutoMovieVector3 } =
      bounds;
    for (const axis of ["x", "y", "z"] as const)
      if (!(Number.isFinite(min[axis]) && Number.isFinite(max[axis]) && min[axis] <= max[axis]))
        violations.push(
          violation(
            "range",
            `${path}.bounds.max.${axis}`,
            `The box of item "${id}" must reach min.${axis} = ${min[axis]} or beyond, not ${max[axis]}; the item is left out`,
            max[axis],
          ),
        );
    if (violations.length === before) sound.push(item);
  }
  return { sound, violations };
}
