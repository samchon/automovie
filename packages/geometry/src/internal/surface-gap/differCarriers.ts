import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot } from "../vectors/vector3/dot";
import { subtract } from "../vectors/vector3/subtract";
import type { ISurfaceCarrier } from "./ISurfaceCarrier";
import { doubtOfCarriers } from "./doubtOfCarriers";
import { spanBelow } from "./spanBelow";

/**
 * Find between which shares two features give vectors that a tie within rounding cannot explain, or can.
 *
 * A place beside a feature by `s` has a square greater by `s²`, so it ties while `s²` is within the doubt.
 * The factor covers both sides of such a place. A true place beside the way does not widen it, because the
 * vectors of two features at one place differ whether or not that place is known.
 *
 * @param isAlike Whether the shares are asked at which they cannot be told apart. Those form one interval.
 */
export function differCarriers(
  one: ISurfaceCarrier,
  other: ISurfaceCarrier,
  from: number,
  to: number,
  isAlike: boolean = false,
): readonly [number, number] | null {
  const start: IAutoMovieVector3 = subtract(one.start, other.start);
  const along: IAutoMovieVector3 = subtract(one.along, other.along);
  const [square, half, constant] = [dot(along, along), dot(start, along), dot(start, start) - 4 * doubtOfCarriers(one, other)];
  return isAlike
    ? spanBelow(square, half, constant, from, to)
    : spanBelow(-square, -half, -constant, from, to);
}
