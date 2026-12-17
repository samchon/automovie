/**
 * Original cosine series including its mean term.
 */
export function humanNeckSourceEven(
  values: readonly number[],
  phase: number,
): number {
  let sum: number = 0;
  for (let k: number = 0; k < values.length; ++k)
    sum += values[k]! * Math.cos(k * phase);
  return sum;
}
