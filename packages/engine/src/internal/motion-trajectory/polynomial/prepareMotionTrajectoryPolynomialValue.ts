/**
 * Read an increment at `u`, preserving the original quartic association.
 */
export function prepareMotionTrajectoryPolynomialValue(
  a: number,
  b: number,
  c: number,
  d: number,
  e?: number,
): (u: number) => number {
  if (e === undefined)
    return (u: number): number => {
    const w: number = 1 - u;
    return u * (a + w * (b + u * (c + w * d)));
  };
  return (u: number): number => {
    const w: number = 1 - u;
    return u * (a + w * (b + u * (c + w * (d + u * e))));
  };
}
