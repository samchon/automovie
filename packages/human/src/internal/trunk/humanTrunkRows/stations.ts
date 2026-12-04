import type { IAutoMovieHumanTrunkRows } from "@automovie/interface";

import { MAX_GAP } from "./MAX_GAP";
import { MERGE } from "./MERGE";

export function stations(
  from: number,
  to: number,
  marks: readonly number[],
  spacing: IAutoMovieHumanTrunkRows.StationsSpacing,
): number[] {
  function gap(y: number): number {
    return Math.min(MAX_GAP, spacing(y));
  }

  // The kept stations: the ends, and each landmark clear of the last kept one
  // and of the chain's top by the merge share of the spacing.
  const kept: number[] = [from];
  for (const y of [...marks].sort((a: number, b: number): number => a - b)) {
    const last: number = kept[kept.length - 1]!;
    if (y - last > MERGE * gap(last) && to - y > MERGE * gap(y)) kept.push(y);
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
