import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { ILeggedTableReading } from "./ILeggedTableReading";

export function readLeggedTableGait<Gait extends string, Effector extends string>(
  reading: ILeggedTableReading<Gait, Effector>,
  name: Gait,
): IAutoMovieGaitTable.IGait<Effector, string> {
  // Callers admit gait names against the table before reading.
  return reading.table.gaits[name]!;
}
