/**
 * The distinct times, ascending.
 */
export function ascending(times: readonly number[]): number[] {
  return [...times]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time: number, index: number, sorted: readonly number[]): boolean =>
        index === 0 || time !== sorted[index - 1],
    );
}
