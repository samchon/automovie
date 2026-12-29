import { weldDistance } from "../mesh-topology/weldDistance";
import type { IBentPart } from "./IBentPart";

/**
 * Omit interior rows only when every omitted row stays within `weldDistance` of the
 * final kept chord, using permitted-slope interval intersection from each kept anchor.
 */
export function fewerRows(
  rows: readonly IBentPart.IRow[],
): readonly IBentPart.IRow[] {
  if (rows.length <= 2) return rows;
  const near: number = weldDistance(
    rows.reduce((most, { follower }) => Math.max(most, Math.abs(follower)), 0),
  );
  const kept: IBentPart.IRow[] = [rows[0]!];
  let anchorIdx: number = 0;
  let slopeLo: number = -Infinity;
  let slopeHi: number = Infinity;

  const chordFitsAll = (fromIdx: number, toIdx: number): boolean => {
    const start: IBentPart.IRow = rows[fromIdx]!;
    const end: IBentPart.IRow = rows[toIdx]!;
    const span: number = end.leader - start.leader;
    if (!(span > 0)) return false;
    const df: number = end.follower - start.follower;
    for (let j: number = fromIdx + 1; j < toIdx; ++j) {
      const mid: IBentPart.IRow = rows[j]!;
      const interp: number =
        start.follower + (df * (mid.leader - start.leader)) / span;
      if (Math.abs(interp - mid.follower) > near) return false;
    }
    return true;
  };

  for (let k: number = 1; k < rows.length; ++k) {
    const anchor: IBentPart.IRow = rows[anchorIdx]!;
    const curr: IBentPart.IRow = rows[k]!;
    const prev: IBentPart.IRow = rows[k - 1]!;
    const dx: number = curr.leader - anchor.leader;
    const monotone: boolean = curr.leader > prev.leader && dx > 0;
    const slope: number = monotone ? (curr.follower - anchor.follower) / dx : NaN;
    const validEndpoint: boolean =
      monotone &&
      slope >= slopeLo &&
      slope <= slopeHi &&
      (k === anchorIdx + 1 || chordFitsAll(anchorIdx, k));
    if (!validEndpoint) {
      if (k - 1 > anchorIdx) {
        kept.push(prev);
        anchorIdx = k - 1;
        slopeLo = -Infinity;
        slopeHi = Infinity;
        const nextDx: number = curr.leader - prev.leader;
        if (nextDx > 0) {
          slopeLo = (curr.follower - near - prev.follower) / nextDx;
          slopeHi = (curr.follower + near - prev.follower) / nextDx;
        }
      } else {
        // Duplicate or non-increasing leader: preserve mandatory break row.
        kept.push(curr);
        anchorIdx = k;
        slopeLo = -Infinity;
        slopeHi = Infinity;
      }
      continue;
    }
    // Narrow the permitted slope corridor from `anchor` through `curr ± near`.
    const lo: number = (curr.follower - near - anchor.follower) / dx;
    const hi: number = (curr.follower + near - anchor.follower) / dx;
    if (lo > slopeLo) slopeLo = lo;
    if (hi < slopeHi) slopeHi = hi;
  }
  if (anchorIdx < rows.length - 1) kept.push(rows[rows.length - 1]!);
  return kept;
}
