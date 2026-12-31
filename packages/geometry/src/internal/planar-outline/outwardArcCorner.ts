import type { IAutoMovieVector2 } from "@automovie/interface";

import {
  type IMotionKeyFraction,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";

// The error must have nonnegative projections on both the outward normal
// and the tangent pointing away from the chord. Otherwise a half circle
// can escape the rectangle next to an endpoint.
export function outwardArcCorner(
  x: IMotionKeyFraction, y: IMotionKeyFraction, nx: IMotionKeyFraction, ny: IMotionKeyFraction,
  tx: IMotionKeyFraction, ty: IMotionKeyFraction,
): IAutoMovieVector2 {
  function sign(value: IMotionKeyFraction): -1 | 1 {
    return value.numerator < 0n ? -1 : 1;
  }
  const chosen: IAutoMovieVector2 =
    !nx.numerator || !ny.numerator
      ? { x: roundMotionKeyFraction(x, sign(nx)), y: roundMotionKeyFraction(y, sign(ny)) }
      : resolveDiagonal();
  // Rounding outward past the largest binary64 value leaves no corner.
  if (Math.abs(chosen.x) === Infinity || Math.abs(chosen.y) === Infinity)
    throw new RangeError(
      "An outward arc hull corner exceeds finite binary64 range.",
    );
  return chosen;

  function resolveDiagonal(): IAutoMovieVector2 {
    // Along one axis both directions agree. Round the other coordinate
    // first, then compensate its adverse projection on the common axis.
    const commonX: boolean = sign(nx) === sign(tx);
    const common: IMotionKeyFraction = commonX ? x : y;
    const other: IMotionKeyFraction = commonX ? y : x;
    const u: IMotionKeyFraction = commonX ? tx : ty;
    const v: IMotionKeyFraction = commonX ? ty : tx;
    // Choose the smaller compensating ratio so the adjustment cannot
    // exceed the rounding error already made on the other coordinate.
    const useTangent: boolean = (u.numerator * u.numerator) * (v.denominator * v.denominator) >=
      (v.numerator * v.numerator) * (u.denominator * u.denominator);
    // If compensation would overflow, rounding the other coordinate in
    // the opposite direction changes which projection needs compensating.
    // On either side the required displacement grows with the error, so
    // only the nearest grid point in each direction can be necessary.
    return candidate(useTangent) ?? candidate(!useTangent) ??
      { x: roundMotionKeyFraction(x, sign(nx)), y: roundMotionKeyFraction(y, sign(ny)) };

    function candidate(tangent: boolean): IAutoMovieVector2 | undefined {
      const value = roundMotionKeyFraction(other, tangent ? sign(commonX ? ny : nx) : sign(v));
      // A directed rounding can exceed the finite range on either axis.
      if (Math.abs(value) === Infinity) return undefined;
      const error = subtractMotionKeyFractions(toMotionKeyFraction(value), other);
      const ratio = tangent ? divideMotionKeyFractions(v, u) : divideMotionKeyFractions(commonX ? ny : nx, commonX ? nx : ny);
      const adjusted = roundMotionKeyFraction(subtractMotionKeyFractions(common, multiplyMotionKeyFractions(error, ratio)), sign(u));
      if (Math.abs(adjusted) === Infinity) return undefined;
      return commonX ? { x: adjusted, y: value } : { x: value, y: adjusted };
    }
  }
}
