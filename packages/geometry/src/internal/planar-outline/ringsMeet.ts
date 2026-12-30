import type { IAutoMoviePolygonBounds, IAutoMovieVector2 } from "@automovie/interface";

import { findMeetingSides } from "./findMeetingSides";
import { placeInRing } from "./placeInRing";
import { polygonBounds } from "./polygonBounds";
import { ringPairRounding } from "./ringPairRounding";

export function ringsMeet(
  a: readonly IAutoMovieVector2[],
  b: readonly IAutoMovieVector2[],
  includeContainment: boolean = false,
  boundsA?: IAutoMoviePolygonBounds.IResult,
  boundsB?: IAutoMoviePolygonBounds.IResult,
): boolean {
  if (a.length === 0 || b.length === 0) return false;
  const left: IAutoMoviePolygonBounds.IResult = boundsA ?? polygonBounds(a);
  const right: IAutoMoviePolygonBounds.IResult = boundsB ?? polygonBounds(b);
  const rounding: number = ringPairRounding(left, right);
  const slack: number = 3 * rounding;
  if (left.max.x + slack < right.min.x || right.max.x + slack < left.min.x ||
      left.max.y + slack < right.min.y || right.max.y + slack < left.min.y)
    return false;
  const countA: number = a.length;
  const sides: { readonly from: IAutoMovieVector2; readonly to: IAutoMovieVector2 }[] = new Array(
    countA + b.length,
  );
  for (let i: number = 0; i < countA; ++i)
    sides[i] = { from: a[i]!, to: a[(i + 1) % countA]! };
  for (let j: number = 0; j < b.length; ++j)
    sides[countA + j] = { from: b[j]!, to: b[(j + 1) % b.length]! };
  if (findMeetingSides(sides, rounding, (one, other) => one < countA && other >= countA, "any"))
    return true;
  // With disjoint boundaries, a single corner decides containment.
  return includeContainment &&
    (placeInRing(a[0]!, b, rounding) >= 0 || placeInRing(b[0]!, a, rounding) >= 0);
}
