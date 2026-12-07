import type { ILeggedStride } from "../leggedStrides-operations/ILeggedStride";
import type { ILeggedTableReading } from "../leggedTable-operations/ILeggedTableReading";
import { readLeggedTableSlowest } from "../leggedTable-operations/readLeggedTableSlowest";

/** Prepare the slowest stride time of the gait in force at a time. */
export function prepareLeggedStanceHalt<Gait extends string, Effector extends string>(
  reading: ILeggedTableReading<Gait, Effector>,
  during: (t: number) => ILeggedStride<Gait>,
): (t: number) => number {
  return (t: number): number => readLeggedTableSlowest(reading, during(t).gait);
}
