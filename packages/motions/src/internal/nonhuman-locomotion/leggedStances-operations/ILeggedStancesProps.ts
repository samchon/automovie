import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import type { ILeggedStride } from "../leggedStrides-operations/ILeggedStride";
import type { ILeggedTablePair } from "../leggedTable-operations/ILeggedTablePair";
import type { ILeggedTableReading } from "../leggedTable-operations/ILeggedTableReading";

/**
 * The gait table reading, strides and trajectory that legged stances are planned from.
 */
export interface ILeggedStancesProps<
  Gait extends string,
  Effector extends string,
> {
  reading: ILeggedTableReading<Gait, Effector>;
  strides: readonly ILeggedStride<Gait>[];
  /** The stride in progress at a time. */
  during: (t: number) => ILeggedStride<Gait>;
  /** Each stride's diagonal and lateral pairs, by stride index. */
  pairs: readonly (readonly ILeggedTablePair<Effector>[])[];
  trajectory: IAutoMovieMotionTrajectory.IPlan;
}
