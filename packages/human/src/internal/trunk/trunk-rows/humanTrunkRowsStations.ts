import type { IAutoMovieHumanTrunkRows } from "@automovie/interface";

import { HUMAN_TRUNK_ROWS_MAX_GAP } from "./HUMAN_TRUNK_ROWS_MAX_GAP";
import { HUMAN_TRUNK_ROWS_MERGE } from "./HUMAN_TRUNK_ROWS_MERGE";

/**
 * The rows of a chain from its first station to its last.
 *
 * @param from The chain's first station, mm.
 * @param to The chain's last station, mm.
 * @param marks Landmark stations to keep, mm, in any order; those outside `(from, to)` are ignored.
 * @param spacing The spacing allowed at a station, mm: the rule of the chain, capped at `MAX_GAP`.
 * @returns Strictly rising stations from `from` to `to`.
 */
export function humanTrunkRowsStations(
  from: number,
  to: number,
  marks: readonly number[],
  spacing: IAutoMovieHumanTrunkRows.StationsSpacing,
): number[] {
  function gap(y: number): number {
    return Math.min(HUMAN_TRUNK_ROWS_MAX_GAP, spacing(y));
  }

  // The kept stations: the ends, and each landmark clear of the last kept one
  // and of the chain's top by the merge share of the spacing.
  const kept: number[] = [from];
  for (const y of [...marks].sort((a: number, b: number): number => a - b)) {
    const last: number = kept[kept.length - 1]!;
    if (
      y - last > HUMAN_TRUNK_ROWS_MERGE * gap(last) &&
      to - y > HUMAN_TRUNK_ROWS_MERGE * gap(y)
    )
      kept.push(y);
  }
  kept.push(to);

  // Each run between kept stations in equal intervals no wider than the
  // narrowest spacing the rule allows over it, sampled at its ends and middle.
  const out: number[] = [from];
  for (let k: number = 1; k < kept.length; k++) {
    const a: number = kept[k - 1]!;
    const b: number = kept[k]!;
    const h: number = Math.min(gap(a), gap((a + b) / 2), gap(b));
    const count: number = Math.max(1, Math.ceil((b - a) / h - 1e-9));
    for (let i: number = 1; i <= count; i++)
      out.push(a + ((b - a) * i) / count);
  }
  return out;
}
