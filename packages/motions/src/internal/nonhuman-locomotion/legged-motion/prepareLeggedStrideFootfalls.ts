import type {
  IAutoMovieGaitTable,
  IAutoMovieMotionCycle,
} from "@automovie/interface";

import type { ILeggedStride } from "../leggedStrides-operations/ILeggedStride";
import type { ILeggedTableReading } from "../leggedTable-operations/ILeggedTableReading";
import { wrapLeggedTablePhase } from "../leggedTable-operations/wrapLeggedTablePhase";

/**
 * Prepare a stride's footfalls as the cycle contract states them: touchdown
 * ratios in [0, 1).
 */
export function prepareLeggedStrideFootfalls<Gait extends string, Effector extends string>(
  reading: ILeggedTableReading<Gait, Effector>,
): (stride: ILeggedStride<Gait>) => IAutoMovieMotionCycle.IFootfall[] {
  return (
    stride: ILeggedStride<Gait>,
  ): IAutoMovieMotionCycle.IFootfall[] =>
    reading.table.limbs.map(
      (
        limb: IAutoMovieGaitTable.ILimb<Effector, string>,
        e: number,
      ): IAutoMovieMotionCycle.IFootfall => ({
        effector: limb.effector,
        touchdown: wrapLeggedTablePhase(stride.slots[e]!.touchdown),
        duty: stride.slots[e]!.duty,
      }),
    );
}
