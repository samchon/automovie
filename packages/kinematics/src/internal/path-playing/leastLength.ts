/**
 * Least length of a vector on its way between two places, from the distance of the straight
 * line to the origin less what the way can bend away from it.
 *
 * @param bend Greatest distance between the way and the straight line.
 */
export function leastLength(
  from: readonly number[],
  to: readonly number[],
  bend: number,
): number {
  const along: readonly number[] = to.map((value, c) => value - from[c]!);
  const length: number = along.reduce((sum, value) => sum + value * value, 0);
  const share: number = length === 0
    ? 0
    : Math.max(
        0,
        Math.min(
          1,
          -along.reduce((sum, value, c) => sum + value * from[c]!, 0) / length,
        ),
      );
  return Math.sqrt(from.reduce((sum, value, c) => {
    const point: number = value + share * along[c]!;
    return sum + point * point;
  }, 0)) - bend;
}
