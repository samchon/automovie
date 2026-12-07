import type { IAutoMovieViewAxis } from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { humanPathRunsLength } from "./humanPathRunsLength";
import { humanPathRunsNearest } from "./humanPathRunsNearest";

/**
 * The run ends of a path: 0 at its first centre, the nearest approach to every interior centre, the polyline length at the last.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Each interior run end is the path station nearest its centre, the limb law's `joints`.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One `nearest` per interior centre.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Run ends that do not increase are refused, since tau is undefined on an empty run.
 * @evidence contracts/development/implementation.md#efficient-algorithms One scan of the path per interior centre.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one bounded array.
 */
export function humanPathRunsEnds(axis: IAutoMovieViewAxis.IAxis, centres: readonly AutoMovieHumanPathRuns.V3[]): number[] {
  const total: number = humanPathRunsLength(centres);
  const out: number[] = centres.map(
    (c: AutoMovieHumanPathRuns.V3, k: number): number =>
      k === 0
        ? 0
        : k === centres.length - 1
          ? total
          : humanPathRunsNearest(axis, total, c),
  );
  if (!out.every((s: number, k: number): boolean => k === 0 || s > out[k - 1]!))
    throw new Error("path run ends must increase");
  return out;
}
