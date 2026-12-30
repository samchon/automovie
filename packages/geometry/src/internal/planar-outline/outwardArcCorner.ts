import type { IAutoMovieVector2 } from "@automovie/interface";

import {
  type IMotionKeyFraction,
  divideMotionKeyFractions as divide,
  multiplyMotionKeyFractions as multiply,
  roundMotionKeyFraction as round,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as exact,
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
      ? { x: round(x, sign(nx)), y: round(y, sign(ny)) }
      : resolveDiagonal();
  if (!Number.isFinite(chosen.x) || !Number.isFinite(chosen.y))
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
      { x: round(x, sign(nx)), y: round(y, sign(ny)) };

    function candidate(tangent: boolean): IAutoMovieVector2 | undefined {
      const value = round(other, tangent ? sign(commonX ? ny : nx) : sign(v));
      // A directed rounding can exceed the finite range on either axis.
      if (Math.abs(value) === Infinity) return undefined;
      const error = subtract(exact(value), other);
      const ratio = tangent ? divide(v, u) : divide(commonX ? ny : nx, commonX ? nx : ny);
      const adjusted = round(subtract(common, multiply(error, ratio)), sign(u));
      if (Math.abs(adjusted) === Infinity) return undefined;
      return commonX ? { x: adjusted, y: value } : { x: value, y: adjusted };
    }
  }
}
