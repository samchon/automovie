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
    // Newton's divided differences keep a constant exactly still even
    // when the first two times are adjacent binary64 numbers.
    const left = b! - a!;
    const right = c! - b!;
    const span = c! - a!;
    return rows[middle]!.map((value, slot: number): number => {
      const incoming = (value - rows[middle - 1]![slot]!) / left;
      const outgoing = (rows[middle + 1]![slot]! - value) / right;
      const change = outgoing - incoming;
      return second <= b!
        ? incoming + change * (((second - a!) + (second - b!)) / span)
        : outgoing + change * (right / span);
    });
  });
}
