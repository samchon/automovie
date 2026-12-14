/**
 * Prepare the two Gram block adjugates after scaling, without their divisor.
 */
export function prepareBilinearSwivelAdjugate(
  cross: number,
): (
  d: readonly [number, number, number, number],
  scale: number,
) => readonly [number, number, number, number] | null {
  return (
    d: readonly [number, number, number, number],
    scale: number,
  ): readonly [number, number, number, number] | null => {
    const d0: number = d[0] / scale;
    const d1: number = d[1] / scale;
    const d2: number = d[2] / scale;
    const d3: number = d[3] / scale;

    // A common scale preserves the circle parameter. Losing a nonzero input
    // on division cannot be interpreted as an exact zero coefficient.
    if (
      (d[0] !== 0 && d0 === 0) ||
      (d[1] !== 0 && d1 === 0) ||
      (d[2] !== 0 && d2 === 0) ||
      (d[3] !== 0 && d3 === 0)
    )
      return null;

    return [d0 + cross * d3, d1 - cross * d2, d2 - cross * d1, d3 + cross * d0];
  };
}
