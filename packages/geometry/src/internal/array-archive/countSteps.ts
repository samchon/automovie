/** The nearest whole number of steps of each value. */
export function countSteps(
  values: ArrayLike<number>,
  steps: number,
): Int32Array<ArrayBuffer> {
  const counts: Int32Array<ArrayBuffer> = new Int32Array(values.length);
  for (let i: number = 0; i < values.length; ++i)
    counts[i] = Math.round(values[i]! * steps);
  return counts;
}
