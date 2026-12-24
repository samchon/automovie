/** Add cubics, each times its factor, and a constant. */
export function sumCubics(
  curves: readonly Float64Array[],
  factors: ArrayLike<number>,
  constant: number,
): Float64Array {
  const sum: Float64Array = Float64Array.of(constant, 0, 0, 0);
  for (const [index, curve] of curves.entries())
    for (let power: number = 0; power < 4; ++power)
      sum[power]! += factors[index]! * curve[power]!;
  return sum;
}
