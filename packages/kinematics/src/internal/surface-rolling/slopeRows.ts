/**
 * Find the rates of rows of numbers at their seconds by the parabola through three neighbours,
 * or by the straight line between two.
 *
 * @param seconds At least two, rising.
 */
export function slopeRows(
  seconds: readonly number[],
  rows: readonly (readonly number[])[],
): readonly (readonly number[])[] {
  const last: number = seconds.length - 1;
  return seconds.map((second: number, index: number): readonly number[] => {
    if (last === 1)
      return rows[0]!.map(
        (value: number, slot: number): number =>
          (rows[1]![slot]! - value) / (seconds[1]! - seconds[0]!),
      );
    const middle: number = Math.min(Math.max(index, 1), last - 1);
    const [a, b, c]: readonly number[] = [
      seconds[middle - 1]!,
      seconds[middle]!,
      seconds[middle + 1]!,
    ];
    const weights: readonly number[] = [
      (2 * second - b! - c!) / ((a! - b!) * (a! - c!)),
      (2 * second - a! - c!) / ((b! - a!) * (b! - c!)),
      (2 * second - a! - b!) / ((c! - a!) * (c! - b!)),
    ];
    return rows[middle]!.map((_, slot: number): number =>
      weights.reduce(
        (sum: number, weight: number, near: number): number =>
          sum + weight * rows[middle - 1 + near]![slot]!,
        0,
      ),
    );
  });
}
