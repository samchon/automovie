/**
 * The one value of a reader of one channel.
 */
export function first(
  read: (ratio: number) => number[],
): (ratio: number) => number {
  return (ratio: number): number => read(ratio)[0]!;
}
