/*
 * Interpolate admitted channel arrays of equal width without mutating them.
 */
export function lerpChannelValues(
  a: number[],
  b: number[],
  t: number,
): number[] {
  return a.map((start: number, index: number): number => {
    const end: number = b[index]!;
    const difference: number = end - start;
    if (
      Math.abs(difference) !== Infinity ||
      Math.abs(start) === Infinity ||
      Math.abs(end) === Infinity
    )
      return start + difference * t;

    // The representable endpoints have opposite signs and their difference
    // overflowed. Weight them before adding so the overflow never enters the
    // convex blend.
    return (1 - t) * start + t * end;
  });
}
