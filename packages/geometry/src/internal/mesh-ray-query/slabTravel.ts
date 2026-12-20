/*
 * Travel along one axis from a coordinate to a box bound. A subnormal nonzero
 * direction component can have an infinite reciprocal while the quotient is
 * finite, so that case divides directly instead of multiplying.
 */
export function slabTravel(
  bound: number,
  coordinate: number,
  inverse: number,
  component: number,
): number {
  const delta: number = bound - coordinate;
  // A zero component leaves no travel to a slab its origin lies on.
  if (delta === 0 && component === 0)
    throw new Error("Ray box travel is indeterminate.");
  // A subnormal component overflows its reciprocal; divide directly then.
  return inverse === Infinity || inverse === -Infinity
    ? delta / component
    : delta * inverse;
}
