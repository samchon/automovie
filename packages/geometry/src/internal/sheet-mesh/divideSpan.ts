/**
 * Divide a span into equal steps no longer than `cell` between its ends and the levels inside it.
 *
 * @param levels Places inside the span that become divisions.
 * @param rounding Metres by which a step may exceed `cell`, so that a span of whole cells does not
 *   gain a step by rounding. A level within it of an end or of another level gives no division.
 */
export function divideSpan(
  least: number,
  most: number,
  levels: readonly number[],
  cell: number,
  rounding: number,
): readonly number[] {
  const marks: number[] = [least];
  for (const level of [...levels].sort((a: number, b: number): number => a - b))
    if (level - marks[marks.length - 1]! > rounding && most - level > rounding)
      marks.push(level);
  marks.push(most);
  return [
    ...marks.slice(1).flatMap((to: number, index: number): readonly number[] => {
      const from: number = marks[index]!;
      const steps: number = Math.max(1, Math.ceil((to - from - rounding) / cell));
      return Array.from(
        { length: steps },
        (_: unknown, step: number): number =>
          from + ((to - from) * step) / steps,
      );
    }),
    most,
  ];
}
