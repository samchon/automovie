import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { ILeggedTableReading } from "./ILeggedTableReading";

/**
 * The limb of a pair and side. The table admits one fore and one hind on
 * each side.
 */
export function limb<Gait extends string, Effector extends string>(
  reading: ILeggedTableReading<Gait, Effector>,
  pair: string,
  side: "left" | "right",
): IAutoMovieGaitTable.ILimb<Effector, string> {
  return reading.table.limbs.find(
    (entry: IAutoMovieGaitTable.ILimb<Effector, string>): boolean =>
      entry.pair === pair && entry.side === side,
  )!;
}
