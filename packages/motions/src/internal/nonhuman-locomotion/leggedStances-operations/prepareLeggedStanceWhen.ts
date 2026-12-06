import type { ILeggedStride } from "../leggedStrides-operations/ILeggedStride";
import type { ILeggedStanceEnd } from "./ILeggedStanceEnd";

/**
 * Prepare the second a stride's clock reaches a turn. Past the end of a
 * trajectory that ends moving, the clock runs on at its period at the end;
 * past one that stops, it never turns again. Each gait's clock is read at the
 * end once, here, and only for a trajectory that ends moving.
 */
export function prepareLeggedStanceWhen<Gait extends string>(
  strides: readonly ILeggedStride<Gait>[],
  finish: number,
  moving: boolean,
): (stride: ILeggedStride<Gait>, turn: number) => number {
  if (!moving)
    return (stride: ILeggedStride<Gait>, turn: number): number =>
      stride.cycle.when(turn);
  // A gait's strides share its clock.
  const ends: Partial<Record<Gait, ILeggedStanceEnd>> = {};
  for (const stride of strides)
    ends[stride.gait] ??= {
      turns: stride.cycle.turns(finish),
      period: stride.cycle.periodAtEnd(),
    };
  return (stride: ILeggedStride<Gait>, turn: number): number => {
    const t: number = stride.cycle.when(turn);
    if (t !== Infinity) return t;
    const end: ILeggedStanceEnd = ends[stride.gait]!;
    return finish + (turn - end.turns) * end.period;
  };
}
