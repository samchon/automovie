import type { ILeggedStride } from "../leggedStrides-operations/ILeggedStride";
import type { ILeggedTableSlot } from "../leggedTable-operations/ILeggedTableSlot";

/**
 * The strides of swing a foot still had to go when the clock stopped: its
 * touchdown's place in the plan's strides less the clock's at the stop.
 */
export function prepareLeggedStanceRemaining<Gait extends string>(
  during: (t: number) => ILeggedStride<Gait>,
): (
  stride: ILeggedStride<Gait>,
  slot: ILeggedTableSlot,
  stop: number,
) => number {
  return (
    stride: ILeggedStride<Gait>,
    slot: ILeggedTableSlot,
    stop: number,
  ): number => {
    const at: ILeggedStride<Gait> = during(stop);
    const now: number =
      at.index + (at.cycle.turns(stop) - at.base) / at.span;
    return Math.max(0, stride.index + slot.touchdown / stride.span - now);
  };
}
