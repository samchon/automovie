import type { IAutoMovieVector2 } from "@automovie/interface";

import {
  type IMotionKeyFraction,
  addMotionKeyFractions as add,
  divideMotionKeyFractions as divide,
  multiplyMotionKeyFractions as multiply,
  roundMotionKeyFraction as round,
  scaleMotionKeyFraction as scale,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as exact,
} from "../exact-polynomials/motionKeyFraction";

// Interpolate before rounding so opposite extremes and closely spaced
// contacts cannot overflow the span or lose a parameter by subtraction.
export function contactMidpoint(
  from: IAutoMovieVector2, to: IAutoMovieVector2, axis: "x" | "y", a: number, b: number,
): IAutoMovieVector2 {
  const other: "x" | "y" = axis === "x" ? "y" : "x";
  // Like-signed endpoints may overflow before division by two.
  if (from[other] === to[other] && Math.abs(a + b) < Infinity) {
    const middle: number = (a + b) / 2;
    return axis === "x" ? { x: middle, y: from.y } : { x: from.x, y: middle };
  }
  const middle: IMotionKeyFraction = scale(add(exact(a), exact(b)), 1n, 2n);
  const along: number = round(middle);
  let across: number = from[other];
  if (from[other] !== to[other]) {
    const start: IMotionKeyFraction = exact(from[axis]);
    const parameter: IMotionKeyFraction = divide(subtract(middle, start), subtract(exact(to[axis]), start));
    const base: IMotionKeyFraction = exact(across);
    across = round(add(base, multiply(parameter, subtract(exact(to[other]), base))));
  }
  return axis === "x" ? { x: along, y: across } : { x: across, y: along };
}
