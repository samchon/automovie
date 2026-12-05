/**
 * Original cosine series including its mean term.
 */
export function humanNeckSourceEven(values: readonly number[], phase: number): number {
  return values.reduce(
    (sum: number, value: number, k: number): number =>
      sum + value * Math.cos(k * phase),
    0,
  );
}
