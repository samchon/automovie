/**
 * Whether every sample is greater than the one before it.
 * Parameter times: The samples, in order.
 * Returns: Whether no two samples share or reverse a clock instant.
 */
export function isStrictlyIncreasing(times: readonly number[]): boolean {
  return times.every(
    (time: number, i: number): boolean => i === 0 || times[i - 1]! < time,
  );
}
