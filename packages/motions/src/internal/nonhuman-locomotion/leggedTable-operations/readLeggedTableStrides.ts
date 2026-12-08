import type {
  IAutoMovieGaitTable,
  IAutoMovieMotionCycle,
} from "@automovie/interface";

import type { ILeggedTableReading } from "./ILeggedTableReading";
import { readLeggedTableGait } from "./readLeggedTableGait";

/**
 * A gait's stride-length rows at the body: each row's speed and stride time
 * scaled by the body's height, the stride time moved through its spread by
 * the body's tempo, and their product the stride length.
 */
export function readLeggedTableStrides<Gait extends string, Effector extends string>(
  reading: ILeggedTableReading<Gait, Effector>,
  name: Gait,
): IAutoMovieMotionCycle.IStride[] {
  return readLeggedTableGait(reading, name).rows.map(
    (row: IAutoMovieGaitTable.IRow<string>): IAutoMovieMotionCycle.IStride => {
      const speed: number = row.speed * reading.scale;
      const time: number =
        (row.stride + reading.tempo * row.deviation) * reading.scale;
      return { speed, length: speed * time };
    },
  );
}
