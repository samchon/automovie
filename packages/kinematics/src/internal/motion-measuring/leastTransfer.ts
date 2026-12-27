/**
 * Minimum of the greatest normalized load on the allowed transfer interval.
 * The caller supplies the zero line, since a load share cannot be negative.
 * Sorting the freshly assembled lines leaves their owner no second array.
 */
export function leastTransfer(
  lines: (readonly [at: number, slope: number])[],
  low: number,
  high: number,
): number {
  // As the transfer grows, each successive highest line is steeper. If it
  // overtakes the previous one before that line starts, the latter never wins.
  lines.sort(([a, m], [b, n]) => m - n || b - a);
  const envelope: { at: number; slope: number; from: number }[] = [];
  for (const [at, slope] of lines) {
    let last = envelope.at(-1);
    if (last?.slope === slope) continue;
    let from = -Infinity;
    while (last) {
      from = (last.at - at) / (slope - last.slope);
      if (from > last.from) break;
      envelope.pop();
      last = envelope.at(-1);
    }
    envelope.push({ at, slope, from: last ? from : -Infinity });
  }
  // The zero line guarantees a minimum. On a flat minimum choose the point
  // nearest zero, including when all slopes have the same sign.
  const index = envelope.findIndex(({ slope }) => slope >= 0);
  const first = envelope[index]!;
  const end = first.slope === 0
    ? (envelope[index + 1]?.from ?? Infinity)
    : first.from;
  const passed = Math.min(
    high,
    Math.max(low, Math.min(end, Math.max(first.from, 0))),
  );
  let share = 0;
  for (const [at, slope] of lines) share = Math.max(share, at + slope * passed);
  return share;
}
