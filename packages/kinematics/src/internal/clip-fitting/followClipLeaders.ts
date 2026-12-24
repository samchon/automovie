import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { readClipRow } from "./readClipRow";

/**
 * Set every coordinate that follows another one by a table of the rig.
 *
 * A follower may lead the next one, so the tables are read again as often as there are
 * tables.
 *
 * @param below Only leaders and followers of links with a smaller number are read. Absent, all.
 */
export function followClipLeaders(rig: IAutoMovieResolvedRig, values: Float64Array, below: number = Infinity): void {
  const tables: readonly IAutoMovieResolvedRig.ITable[] = rig.couplings.filter((coupling) => coupling.type === "table");
  for (let round: number = 0; round < tables.length; ++round)
    for (const { leader, follower, rows } of tables)
      if (rig.coordinates[leader]!.link < below && rig.coordinates[follower]!.link <= below)
        values[follower] = readClipRow(rows, 2, values[leader]!, 1);
}
