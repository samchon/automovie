import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { preparePoseBoneDemand } from "./preparePoseBoneDemand";

/*
 * The rows a read of the requested bones returns, and the ancestor closure it
 * composes: every row when no names are given or every row is demanded.
 */
export function preparePoseDemand(
  rig: IPreparedSkeletonRig,
  requested?: readonly AutoMovieHumanoidBone[],
): IPreparedPoseDemand {
  const count: number = rig.tables.count;
  const rows: readonly number[] = preparePoseBoneDemand(
    rig.rows,
    count,
    requested,
  );
  if (requested === undefined || rows.length === count)
    return { rows, closure: undefined };
  const needed: boolean[] = new Array<boolean>(count).fill(false);
  for (const row of rows)
    for (
      let at: number = row;
      at >= 0 && needed[at] === false;
      at = rig.tables.parents[at]!
    )
      needed[at] = true;
  const closure: number[] = [];
  for (let row: number = 0; row < count; ++row)
    if (needed[row] === true) closure.push(row);
  return { rows, closure };
}
