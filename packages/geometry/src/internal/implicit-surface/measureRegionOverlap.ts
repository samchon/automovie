/**
 * Measure how far the boxes of two regions reach into each other, metres. It is negative where
 * they lie apart along an axis, and zero where they touch.
 *
 * @param bounds The lowest and the highest corner of each region's box.
 */
export function measureRegionOverlap(
  bounds: ArrayLike<number>,
  a: number,
  b: number,
): number {
  let least: number = Infinity;
  for (let axis: number = 0; axis < 3; ++axis) {
    const one: number = 6 * a + axis;
    const two: number = 6 * b + axis;
    least = Math.min(
      least,
      Math.min(bounds[one + 3]!, bounds[two + 3]!) - Math.max(bounds[one]!, bounds[two]!),
    );
  }
  return least;
}
