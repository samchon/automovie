/**
 * Pair the corners of two seam sides by their shares of the length.
 *
 * GarmentCode d449629979 (MIT), `pygarment/garmentcode/connector.py`,
 * `StitchingRule.match_interfaces` and `_match_to_fractions`: corners closer than
 * the limit, or than half the shortest piece, are one. A corner without a partner
 * breaks the other side at its own share.
 *
 * @param a Ascending shares of one side's corners, the last at 1.
 * @param b The same of the other side.
 * @param limit Greatest difference of two shares that meet.
 * @returns Both shares of each corner in order, the last at the end of both sides.
 */
export function matchStitchRuns(
  a: readonly number[],
  b: readonly number[],
  limit: number,
): [number, number][] {
  const shortest: number = Math.min(
    ...[a, b].flatMap((side) => side.map((share, i) => share - (side[i - 1] ?? 0))),
  );
  const near: number = Math.min(limit, shortest / 2);
  const pairs: [number, number][] = [];
  let i: number = 0;
  let j: number = 0;
  while (i < a.length && j < b.length) {
    const s: number = a[i]!;
    const t: number = b[j]!;
    if (Math.abs(s - t) <= near) pairs.push([a[i++]!, b[j++]!]);
    else if (s < t) pairs.push([a[i]!, a[i++]!]);
    else pairs.push([b[j]!, b[j++]!]);
  }
  return pairs;
}
