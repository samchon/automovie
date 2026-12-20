import type {
  IAutoMovieTimedOccupancy,
  IAutoMovieVector3,
} from "@automovie/interface";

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
 * @throws {Error} When an id repeats, an interval is not finite and ordered,
 *   or a box is not finite with `min` ≤ `max`.
 */
export function joinTimedOccupancy(
  items: readonly IAutoMovieTimedOccupancy.IItem[],
): IAutoMovieTimedOccupancy.IResult {
  admit(items);
  const sorted: IAutoMovieTimedOccupancy.IItem[] = [...items].sort(
    (a: IAutoMovieTimedOccupancy.IItem, b: IAutoMovieTimedOccupancy.IItem): number =>
      a.start - b.start || compare(a.id, b.id),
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
      const [low, high] = compare(a.id, b.id) < 0 ? [a, b] : [b, a];
      pairs.push({
        a: low.id,
        b: high.id,
        start: Math.max(a.start, b.start),
        end: Math.min(a.end, b.end),
      });
    }
  }
  pairs.sort(
    (x: IAutoMovieTimedOccupancy.IPair, y: IAutoMovieTimedOccupancy.IPair): number =>
      compare(x.a, y.a) || compare(x.b, y.b),
  );
  const all: number = items.length < 2 ? 0 : (items.length * (items.length - 1)) / 2;
  return { pairs, counts: { tested, skipped: all - tested } };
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

/** Throw on a repeated id, an unordered interval or an inverted box. */
function admit(items: readonly IAutoMovieTimedOccupancy.IItem[]): void {
  const ids: Set<string> = new Set();
  for (const [index, item] of items.entries()) {
    if (ids.has(item.id))
      throw new Error(`items[${index}].id "${item.id}" repeats an earlier item's id.`);
    ids.add(item.id);
    if (!(Number.isFinite(item.start) && Number.isFinite(item.end) && item.start <= item.end))
      throw new Error(`items[${index}] must occupy a finite interval with start <= end.`);
    const { min, max }: { min: IAutoMovieVector3; max: IAutoMovieVector3 } = item.bounds;
    for (const axis of ["x", "y", "z"] as const)
      if (!(Number.isFinite(min[axis]) && Number.isFinite(max[axis]) && min[axis] <= max[axis]))
        throw new Error(`items[${index}].bounds must be finite with min.${axis} <= max.${axis}.`);
  }
}

/** Code-unit order of two ids. */
function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
