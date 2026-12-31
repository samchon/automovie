import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Minimum of the greatest normalized load on the allowed transfer interval.
 * The caller supplies the zero line, since a load share cannot be negative.
 * Sorting the freshly assembled lines leaves their owner no second array.
 *
 * @returns `Infinity` where the share itself is beyond binary64, and `null` where a line or the place of the least
 *   share is, so that nothing tells the answer.
 */
export function leastTransfer(
  lines: (readonly [at: number, slope: number])[],
  low: number,
  high: number,
): number | null {
  const { overflowsBinary64 } = AutoMovieGeometryMath;
  // As the transfer grows, each successive highest line is steeper. If it
  // overtakes the previous one before that line starts, the latter never wins.
  lines.sort(([a, m], [b, n]) => m - n || b - a);
  const envelope: { at: number; slope: number; from: number }[] = [];
  for (const [at, slope] of lines) {
    if (overflowsBinary64(at) || overflowsBinary64(slope)) return null;
    let last = envelope.at(-1);
    if (last?.slope === slope) continue;
    let from = -Infinity;
    while (last) {
      from = crossing(last.at, last.slope, at, slope);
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
  if (overflowsBinary64(passed)) return null;
  let share = 0;
  for (const [at, slope] of lines) share = Math.max(share, valueAt(at, slope, passed));
  return share;
}

/** Where a steeper line overtakes another one. Opposite lines can differ by more than the greatest number. */
function crossing(at: number, slope: number, nextAt: number, nextSlope: number): number {
  const { overflowsBinary64 } = AutoMovieGeometryMath;
  const over = at - nextAt;
  const gain = nextSlope - slope;
  // The halves cancel in the quotient. What halving takes from a tiny number does not count beside one that overflows.
  return overflowsBinary64(over) || overflowsBinary64(gain)
    ? (at / 2 - nextAt / 2) / (nextSlope / 2 - slope / 2)
    : over / gain;
}

/** A line at a place. Its slope alone can pass the greatest number where the sum does not. */
function valueAt(at: number, slope: number, passed: number): number {
  const rise = slope * passed;
  return AutoMovieGeometryMath.overflowsBinary64(rise)
    ? 2 * (at / 2 + (slope / 2) * passed)
    : at + rise;
}
