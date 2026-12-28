import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { findMeetingSides } from "./findMeetingSides";

/** Whether any edge of one ring touches or crosses any edge of the other, but for their rounding. */
export function ringsMeet(
  a: readonly IAutoMovieVector2[],
  b: readonly IAutoMovieVector2[],
): boolean {
  if (a.length === 0 || b.length === 0) return false;
  const rounding: number = planarRounding([...a, ...b], "x", "y");
  const slack: number = 3 * rounding;
  let aMinX: number = Infinity;
  let aMaxX: number = -Infinity;
  let aMinY: number = Infinity;
  let aMaxY: number = -Infinity;
  for (let i: number = 0; i < a.length; ++i) {
    const p: IAutoMovieVector2 = a[i]!;
    if (p.x < aMinX) aMinX = p.x;
    if (p.x > aMaxX) aMaxX = p.x;
    if (p.y < aMinY) aMinY = p.y;
    if (p.y > aMaxY) aMaxY = p.y;
  }
  let bMinX: number = Infinity;
  let bMaxX: number = -Infinity;
  let bMinY: number = Infinity;
  let bMaxY: number = -Infinity;
  for (let i: number = 0; i < b.length; ++i) {
    const p: IAutoMovieVector2 = b[i]!;
    if (p.x < bMinX) bMinX = p.x;
    if (p.x > bMaxX) bMaxX = p.x;
    if (p.y < bMinY) bMinY = p.y;
    if (p.y > bMaxY) bMaxY = p.y;
  }
  if (
    aMaxX + slack < bMinX ||
    bMaxX + slack < aMinX ||
    aMaxY + slack < bMinY ||
    bMaxY + slack < aMinY
  )
    return false;
  const countA: number = a.length;
  const sides: { readonly from: IAutoMovieVector2; readonly to: IAutoMovieVector2 }[] = new Array(
    countA + b.length,
  );
  for (let i: number = 0; i < countA; ++i)
    sides[i] = { from: a[i]!, to: a[(i + 1) % countA]! };
  for (let j: number = 0; j < b.length; ++j)
    sides[countA + j] = { from: b[j]!, to: b[(j + 1) % b.length]! };
  return findMeetingSides(sides, rounding, (one, other) => one < countA && other >= countA) !== null;
}
