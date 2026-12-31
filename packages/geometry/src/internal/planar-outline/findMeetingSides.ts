import type { IAutoMovieVector2 } from "@automovie/interface";

import { segmentsMeet } from "./segmentsMeet";

/**
 * Find the first two of many segments that meet, first by the order in which they are given.
 *
 * The segments are taken from left to right by their least `x`, and each is compared with those
 * alone that start before it ends.
 *
 * @param rounding How far each coordinate may be off.
 * @param counts Whether two segments may not meet, by their indices, the lesser one first.
 */
export function findMeetingSides(
  sides: readonly { readonly from: IAutoMovieVector2; readonly to: IAutoMovieVector2 }[],
  rounding: number,
  counts: (one: number, other: number) => boolean,
  order: "first" | "any" = "first",
): readonly [number, number] | null {
  const boxes = sides
    .map(({ from, to }, index) => {
      const ax: number = from.x;
      const ay: number = from.y;
      const bx: number = to.x;
      const by: number = to.y;
      return {
        index, left: Math.min(ax, bx), right: Math.max(ax, bx),
        low: Math.min(ay, by), high: Math.max(ay, by),
      };
    })
    .sort((one, other) => one.left - other.left || one.index - other.index);
  // An end counts as on a segment up to twice the rounding beyond it.
  const slack: number = 3 * rounding;
  let first: readonly [number, number] | null = null;
  for (const [at, one] of boxes.entries())
    for (let next: number = at + 1; next < boxes.length; ++next) {
      const other = boxes[next]!;
      if (other.left > one.right + slack) break;
      if (other.low > one.high + slack || one.low > other.high + slack)
        continue;
      const a: number = Math.min(one.index, other.index);
      const b: number = Math.max(one.index, other.index);
      if (first !== null && (a > first[0] ||
        (a === first[0] &&
        b >= first[1])))
        continue;
      const left = sides[a]!;
      const right = sides[b]!;
      if (
        counts(a, b) &&
        segmentsMeet(left.from, left.to, right.from, right.to, rounding) !== null
      ) {
        if (order === "any") return [a, b];
        first = [a, b];
      }
    }
  return first;
}
