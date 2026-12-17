import type { IAutoMovieViewAxis } from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanPathRunsLength } from "./humanPathRunsLength";
import { humanPathRunsNearest } from "./humanPathRunsNearest";

/**
 * The run ends of a path: 0 at its first centre, the nearest approach to every interior centre, the polyline length at the last.
 */
export function humanPathRunsEnds(
  axis: IAutoMovieViewAxis.IAxis,
  centres: readonly AutoMovieHumanPathRuns.V3[],
): number[] {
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
