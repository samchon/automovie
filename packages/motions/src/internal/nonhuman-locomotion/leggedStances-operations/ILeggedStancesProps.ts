import type { IAutoMovieMotionTrajectory } from "@automovie/interface";
import type { ILeggedStride } from "../leggedStrides-operations/ILeggedStride";
import type { ILeggedTableReading } from "../leggedTable-operations/ILeggedTableReading";

/**
 * The gait table reading, strides and trajectory that legged stances are planned from.
 */
export interface ILeggedStancesProps<Gait extends string, Effector extends string> {
  reading: ILeggedTableReading<Gait, Effector>;
  strides: readonly ILeggedStride<Gait>[];
  trajectory: IAutoMovieMotionTrajectory.IPlan;
}
