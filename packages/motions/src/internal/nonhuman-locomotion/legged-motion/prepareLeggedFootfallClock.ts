import { AutoMovieEngineMotionCycle } from "@automovie/engine";
import type { IAutoMovieMotionCycle } from "@automovie/interface";

import type { ILeggedStride } from "../leggedStrides-operations/ILeggedStride";

/**
 * The published stride clock: one turn per stride, read inside each stride
 * from its gait's clock, so it is continuous and non-decreasing across changes
 * of gait. Its footfalls are the stride in progress's.
 */
export function prepareLeggedFootfallClock<Gait extends string>(
  strides: readonly ILeggedStride<Gait>[],
  during: (t: number) => ILeggedStride<Gait>,
  footfalls: readonly (readonly IAutoMovieMotionCycle.IFootfall[])[],
): IAutoMovieMotionCycle.IPlanned {
  function turns(t: number): number {
    const stride: ILeggedStride<Gait> = during(t);
    const ratio: number = (stride.cycle.turns(t) - stride.base) / stride.span;
    return (
      stride.index + (stride.end === Infinity ? ratio : Math.min(1, ratio))
    );
  }
  const first: number = turns(strides[0]!.start);
  return {
    ...AutoMovieEngineMotionCycle.prepareFromTurns({
      name: "stride",
      offset: first,
      turns,
      when: (target: number): number => {
        if (target <= first) return strides[0]!.start;
        const stride: ILeggedStride<Gait> =
          strides[Math.min(Math.floor(target), strides.length - 1)]!;
        // A trajectory that ends moving stops turning at its final stride.
        if (stride.end !== Infinity && target > stride.index + 1)
          return Infinity;
        return stride.cycle.when(
          stride.base + (target - stride.index) * stride.span,
        );
      },
      period: (t: number): number => {
        const stride: ILeggedStride<Gait> = during(t);
        return stride.cycle.period(t) * stride.span;
      },
    }),
    footfalls: (t: number): readonly IAutoMovieMotionCycle.IFootfall[] =>
      footfalls[during(t).index]!,
  };
}
