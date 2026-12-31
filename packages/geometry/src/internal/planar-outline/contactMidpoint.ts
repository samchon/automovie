import type { IAutoMovieVector2 } from "@automovie/interface";

import {
  type IMotionKeyFraction,
  addMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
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
  const middle: IMotionKeyFraction = scaleMotionKeyFraction(addMotionKeyFractions(toMotionKeyFraction(a), toMotionKeyFraction(b)), 1n, 2n);
  const along: number = roundMotionKeyFraction(middle);
  let across: number = from[other];
  if (from[other] !== to[other]) {
    const start: IMotionKeyFraction = toMotionKeyFraction(from[axis]);
    const parameter: IMotionKeyFraction = divideMotionKeyFractions(subtractMotionKeyFractions(middle, start), subtractMotionKeyFractions(toMotionKeyFraction(to[axis]), start));
    const base: IMotionKeyFraction = toMotionKeyFraction(across);
    across = roundMotionKeyFraction(addMotionKeyFractions(base, multiplyMotionKeyFractions(parameter, subtractMotionKeyFractions(toMotionKeyFraction(to[other]), base))));
  }
  return axis === "x" ? { x: along, y: across } : { x: across, y: along };
}
