import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { clone } from "../curve/engineCurveMath64/clone";
import { interpolateBernsteinRow } from "./interpolateBernsteinRow";
import { splitBernsteinVector } from "./splitBernsteinVector";

/**
 * Return the exact algebraic restriction to ordered local endpoints inside
 * [0,1].
 */
export function restrictBernsteinVector(
  c: readonly AutoMovieVector3Tuple[],
  a: number,
  b: number,
): AutoMovieBernsteinPolynomial64 {
  if (a < 0 || b <= a || b > 1)
    throw new Error("A restriction must lie in its original chart");
  const owned: AutoMovieBernsteinPolynomial64 =
    b === 1 ? c.map(clone) : splitBernsteinVector(c, b)[0];
  // Reducing the owned row leaves its right-hand controls in place, so the
  // discarded left part is never copied.
  if (a > 0)
    for (let length: number = owned.length; length > 1; --length)
      interpolateBernsteinRow(owned, length, a / b);
  return owned;
}
