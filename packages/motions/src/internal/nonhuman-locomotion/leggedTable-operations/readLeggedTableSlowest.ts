import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { ILeggedTableReading } from "./ILeggedTableReading";
import { readLeggedTableGait } from "./readLeggedTableGait";

/** A gait's slowest stride time at the body, seconds: the cadence a halting foot finishes its swing at. */
export function readLeggedTableSlowest<Gait extends string, Effector extends string>(
  reading: ILeggedTableReading<Gait, Effector>,
  name: Gait,
): number {
  const row: IAutoMovieGaitTable.IRow<string> = readLeggedTableGait(
    reading,
    name,
  ).rows[0]!;
  return (row.stride + reading.tempo * row.deviation) * reading.scale;
}
