import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";

/**
 * Keep the two ends of each changing interval. Layer depths hold between changes,
 * while a press returns to zero on the next row unless another press replaces it.
 */
export function prepareSurfaceClock(
  seconds: readonly number[],
  changes: ReadonlySet<number>,
  release: boolean,
): (second: number) => { readonly row: number; readonly share: number } {
  const needed: Set<number> = new Set();
  for (const row of changes) {
    if (row < 0 || row >= seconds.length) continue;
    if (row > 0) needed.add(row - 1);
    needed.add(row);
    if (release && row + 1 < seconds.length) needed.add(row + 1);
  }
  const rows: number[] = [...needed].sort((a, b) => a - b);
  const times: number[] = rows.map((row) => seconds[row]!);
  const after = prepareFirstAfter(times.length, (i) => times[i]!);
  return (second) => {
    const next: number = after(second);
    if (next === 0) return { row: release ? -1 : 0, share: 0 };
    const row: number = rows[next - 1]!;
    if (rows[next] !== row + 1) return { row, share: 0 };
    const from: number = times[next - 1]!;
    const to: number = times[next]!;
    const span: number = to - from;
    const share: number = span === Infinity
      ? (second / 2 - from / 2) / (to / 2 - from / 2)
      : (second - from) / span;
    return { row, share };
  };
}
