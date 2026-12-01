import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";

/*
 * The rows of the requested bones, ascending, each once; every row when no
 * names are given. A name the rig does not reach has none.
 */
export function preparePoseBoneDemand(
  rig: IPreparedSkeletonRig,
  requested?: readonly AutoMovieHumanoidBone[],
): readonly number[] {
  const demanded: boolean[] = new Array<boolean>(rig.tables.count).fill(
    requested === undefined,
  );
  for (const name of requested ?? []) {
    const row: number = rig.rows[AutoMovieEngineBoneIndex[name]] ?? -1;
    if (row >= 0) demanded[row] = true;
  }
  return [...demanded.keys()].filter((row: number): boolean => demanded[row]!);
}
