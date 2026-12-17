import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import type { IAutoMovieHumanF1Placing } from "../f1-contracts/IAutoMovieHumanF1Placing";
import type { IHumanPlacingTable } from "./IHumanPlacingTable";

/**
 * Determine the owning skeletal segment for each straight run between
 * consecutive path centres of a conic family.
 *
 * Anatomical basis (`Derived`):
 * - Run `k` spans from centre `k` to centre `k + 1`. When centre `k + 1` is a
 *   segment's own proximal joint origin (`local === [0, 0, 0]`), the bone
 *   terminating at that joint is its parent segment (for example, the elbow
 *   joint centre is the forearm's origin and terminates the humerus run).
 * - Otherwise the centre is a non-origin datum inside its own segment, which
 *   owns the run.
 */
export function resolveHumanPlacementRuns(
  table: IHumanPlacingTable,
  family: string,
): string[] {
  const names: readonly string[] | undefined = table.paths[family];
  if (names === undefined)
    throw new Error("placement has no path for " + family);
  return names.slice(1).map((name: string): string => {
    const far: IAutoMovieHumanF1Placing.IPlaced | undefined =
      table.points[name];
    if (far === undefined) throw new Error("placement has no point " + name);
    const parent: string | null =
      table.chain.find(
        (joint: IAutoMovieHumanSegmentJoint): boolean =>
          joint.name === far.frame,
      )?.parent ?? null;
    return far.local.every((x: number): boolean => x === 0) && parent !== null
      ? parent
      : far.frame;
  });
}
