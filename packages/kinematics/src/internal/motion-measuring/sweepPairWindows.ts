import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

interface ICentre extends IAutoMovieVector3 {
  readonly radius: number;
}

interface IWindow {
  readonly axis: "x" | "y" | "z";
  readonly sign: number;
  readonly reverse: boolean;
  low: number;
  high: number;
}

const NORMAL_SQUARE: number = Number.MIN_VALUE / Number.EPSILON;

/**
 * Intersect ordered windows before measuring individual bounds.
 *
 * Every run is a consecutive range of optional pairs of one link. Read
 * all intervening required pairs in their original order. An unordered
 * axis supplies no window. The returned ordinals always refer to pairs.
 *
 * @reference [Zomorodian and Edelsbrunner, section 2](https://pub.ista.ac.at/~edels/Papers/2002-01-FastBoxIntersection.pdf#page=5)
 *   for the one-way scan of ordered points against intervals.
 * @reference [Rump, section 1](https://www.tuhh.de/ti3/paper/rump/Ru11alt.pdf)
 *   for rounding and underflow in sums of products.
 */
export function sweepPairWindows(
  centres: readonly ICentre[],
  pairs: readonly AutoMoviePhysicsClearanceProof.IPair[],
  runs: readonly [row: number, column: number, start: number, end: number][],
  first: number,
  last: number,
  sweep: boolean,
  radiusMax: number,
): readonly number[] | undefined {
  const selected: number[] = [];
  let upper: number = Infinity;
  let next: number = runs[0]![2];
  visit(0, next, true);

  // Keep the radius allowance fixed. The upper bound can shrink across
  // rows, so the low cursor can only advance. An old high cursor may
  // admit extra columns, which the individual bounds still examine.
  const windows: IWindow[] = [];
  const allowance: number = sweep && radiusMax > upper
    ? activeRadii()
    : radiusMax + radiusMax;
  if (sweep && upper + allowance < Infinity) {
    for (const axis of ["x", "y", "z"] as const) {
      const a: number = centres[runs[0]![0]]![axis];
      const b: number = centres[runs.at(-1)![0]]![axis];
      const c: number = centres[first]![axis];
      const d: number = centres[last]![axis];
      // If monotone, both farthest cross-pairs are already in range.
      // Otherwise an ordered sweep could not use this axis anyway.
      if (
        Math.max(Math.max(a, b) - Math.min(c, d), Math.max(c, d) - Math.min(a, b)) <=
        upper + allowance
      )
        continue;
      const order: number = c > d ? -1 : 1;
      const sign: number = a > b ? -1 : 1;
      let previous: number = order * c;
      let column: number = first + 1;
      for (; column <= last; ++column) {
        const value: number = order * centres[column]![axis];
        if (previous <= value) previous = value;
        else break;
      }
      if (column <= last) continue;
      previous = sign * a;
      let row: number = 1;
      for (; row < runs.length; ++row) {
        const value: number = sign * centres[runs[row]![0]]![axis];
        if (previous <= value) previous = value;
        else break;
      }
      if (row === runs.length)
        windows.push({ axis, sign, reverse: sign !== order, low: first, high: first });
    }
  }
  for (const [a, b, start, end] of runs) {
    if (next < start) visit(next, start, true);
    let from: number = start;
    let to: number = end;
    const width: number = upper + allowance;
    for (const window of windows) {
      const { axis, sign, reverse } = window;
      const x: number = centres[a]![axis];
      // Subtract first. Adding a small width to a large coordinate can
      // change which side of a closed boundary a column falls on.
      while (window.low <= last &&
        sign * (x -
          centres[reverse ? first + last - window.low : window.low]![axis]) > width)
        ++window.low;
      window.high = Math.max(window.high, window.low);
      while (window.high <= last &&
        sign * (centres[reverse ? first + last - window.high : window.high]![axis] -
          x) <= width)
        ++window.high;
      from =
        Math.max(from, start + (reverse ? first + last + 1 - window.high : window.low) - b);
      to =
        Math.min(to, start + (reverse ? first + last + 1 - window.low : window.high) - b);
      if (from >= to) break;
    }
    if (from < to) visit(from, to, false);
    next = end;
  }
  if (next < pairs.length) visit(next, pairs.length, true);
  return selected.length < pairs.length ? selected : undefined;

  function visit(from: number, to: number, required: boolean): void {
    for (let i: number = from; i < to; ++i) {
      const { a, b } = pairs[i]!;
      const one: ICentre = centres[a]!;
      const other: ICentre = centres[b]!;
      const dx: number = Math.abs(one.x - other.x);
      const dy: number = Math.abs(one.y - other.y);
      const dz: number = Math.abs(one.z - other.z);
      const reach: number = one.radius + other.radius;
      const limit: number = upper + reach;
      if (!required && Math.max(dx, dy, dz) > limit) continue;
      const span: number = dx + dy + dz;
      if (!required && span > limit) {
        // In units of half an epsilon each square has two input errors,
        // one product and at most two additions. Across both sides allow
        // ten units, three for subnormal products and one for the guard.
        const square: number = limit * limit;
        if (square >= NORMAL_SQUARE && square < Infinity &&
          dx * dx + dy * dy + dz * dz > square * (1 + 8 * Number.EPSILON))
          continue;
      }
      selected.push(i);
      upper = Math.min(upper, span + reach);
    }
  }

  // A single wide column outside every row need not widen the other
  // columns. Test against the box of all row centres, using the largest
  // row radius. This only tightens the width, it never reorders a pair.
  function activeRadii(): number {
    let x0: number = Infinity, y0: number = Infinity, z0: number = Infinity;
    let x1: number = -Infinity, y1: number = -Infinity, z1: number = -Infinity;
    let rowRadius: number = 0;
    for (const [row] of runs) {
      const { x, y, z, radius } = centres[row]!;
      rowRadius = Math.max(rowRadius, radius);
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      z0 = Math.min(z0, z);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
      z1 = Math.max(z1, z);
    }
    let columnRadius: number = 0;
    for (let i: number = first; i <= last; ++i) {
      const { x, y, z, radius } = centres[i]!;
      if (radius <= columnRadius) continue;
      if (
        Math.max(x0 - x, y0 - y, z0 - z, x - x1, y - y1, z - z1) >
        upper + (rowRadius +
        radius)
      )
        continue;
      columnRadius = radius;
    }
    return rowRadius + columnRadius;
  }
}
