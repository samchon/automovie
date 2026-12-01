import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";

/*
 * The rows of the requested bones, ascending, each once; every row when no
 * names are given. A name the rig does not reach has none.
 */
export function preparePoseBoneDemand(
  rows: Int32Array,
  count: number,
  requested?: readonly AutoMovieHumanoidBone[],
): readonly number[] {
  const demanded: number[] = [];
  if (requested === undefined)
    for (let row: number = 0; row < count; ++row) demanded.push(row);
  else {
    for (const name of requested) {
      const row: number = rows[AutoMovieEngineBoneIndex[name]] ?? -1;
      if (row >= 0 && !demanded.includes(row)) demanded.push(row);
    }
    demanded.sort((left: number, right: number): number => left - right);
  }
  return demanded;
}
