/**
 * The narrowest knot spacing a hand trajectory refines to, seconds: half a
 * frame at 60 frames a second. A solved arm that flips branch for an instant
 * gives the hand a millimetre jump no trajectory meets, and AutoKnots would
 * halve around it down to binary64's resolution of the second, one arm solve
 * per knot; the minimum-jerk spline through those crowded knots then rings by
 * tenths of a metre beside them. Bounded here, a span refines no finer than a
 * frame resolves, and a span that converges coarser keeps every knot it had.
 */
export const FINEST: number = 1 / 120;
