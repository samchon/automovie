import type { IAutoMovieMotionTrajectory } from "@automovie/interface";
import type { ILeggedStride } from "../leggedStrides";
import type { ILeggedTableReading } from "../leggedTable";

export interface ILeggedStancesProps<Gait extends string, Effector extends string> {
  reading: ILeggedTableReading<Gait, Effector>;
  strides: readonly ILeggedStride<Gait>[];
  trajectory: IAutoMovieMotionTrajectory.IPlan;
}
