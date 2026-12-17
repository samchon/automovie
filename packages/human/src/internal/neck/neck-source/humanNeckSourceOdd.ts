/**
 * Original sine series, whose full-period mean is zero.
 */
export function humanNeckSourceOdd(
  values: readonly number[],
  phase: number,
): number {
  let sum: number = 0;
  for (let k: number = 0; k < values.length; ++k)
    sum += values[k]! * Math.sin((k + 1) * phase);
  return sum;
}
