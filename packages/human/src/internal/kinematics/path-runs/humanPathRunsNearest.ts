import type { IAutoMovieViewAxis } from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";

/**
 * The path station nearest a point: a scan every millimetre from 0 to `to`, refined by 60 golden-section steps within the best
 * millimetre either side. A definition, not a tuned search: the limb law's `nearest`, which read f1's limb sites.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The station minimizing the path origin's distance to the point on [0, to], a unimodal refinement around the best millimetre.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One scan and one golden-section bracket.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts The nearest station is read, never clamped to a path end.
 * @evidence contracts/development/implementation.md#efficient-algorithms ceil(to) + 1 axis reads for the scan and 120 for the refinement.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure query coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains nothing beyond its scalar result.
 */
export function humanPathRunsNearest(axis: IAutoMovieViewAxis.IAxis, to: number, p: AutoMovieHumanPathRuns.V3): number {
  function d(s: number): number {
    const o: readonly number[] = axis.at(s).origin;
    return Math.hypot(o[0]! - p[0]!, o[1]! - p[1]!, o[2]! - p[2]!);
  }
  let best: number = 0;
  for (let s: number = 0; s <= to; s += 1) if (d(s) < d(best)) best = s;
  let a: number = Math.max(0, best - 1);
  let b: number = Math.min(to, best + 1);
  for (let i: number = 0; i < 60; ++i) {
    const m1: number = a + (b - a) * 0.382;
    const m2: number = a + (b - a) * 0.618;
    if (d(m1) < d(m2)) b = m2;
    else a = m1;
  }
  return (a + b) / 2;
}
