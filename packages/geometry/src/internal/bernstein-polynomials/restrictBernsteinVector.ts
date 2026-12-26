import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { clone } from "../curve/engineCurveMath64/clone";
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
  if (!(0 <= a && a < b && b <= 1))
    throw new Error("A restriction must lie in its original chart");
  const left: AutoMovieBernsteinPolynomial64 =
    b === 1 ? c.map(clone) : splitBernsteinVector(c, b)[0];
  return a === 0 ? left : splitBernsteinVector(left, a / b)[1];
}
