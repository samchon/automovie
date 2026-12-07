/**
 * Original sine series, whose full-period mean is zero.
 */
export function humanNeckSourceOdd(values: readonly number[], phase: number): number {
  return values.reduce(
    (sum: number, value: number, k: number): number =>
      sum + value * Math.sin((k + 1) * phase),
    0,
  );
}
