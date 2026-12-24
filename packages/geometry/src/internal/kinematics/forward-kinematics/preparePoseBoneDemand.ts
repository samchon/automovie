import type { AutoMovieHumanoidBone } from "@automovie/interface";

import * as AutoMovieGeometrySkeletonBonesOperations from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

/** Select unique, reachable rows in ascending order. Omission selects all. */
export function preparePoseBoneDemand(
  rig: IPreparedSkeletonRig,
  requested?: readonly AutoMovieHumanoidBone[],
): readonly number[] {
  const demanded: boolean[] = new Array<boolean>(rig.tables.count).fill(
    requested === undefined,
  );
  for (const name of requested ?? []) {
    const row: number = rig.rows[BONE_INDEX[name]] ?? -1;
    if (row >= 0) demanded[row] = true;
  }
  return [...demanded.keys()].filter((row: number): boolean => demanded[row]!);
}
