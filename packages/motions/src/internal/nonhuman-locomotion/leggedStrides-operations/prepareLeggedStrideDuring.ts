import { AutoMovieCoreKeyframeSearch } from "@automovie/core";

import type { ILeggedStride } from "./ILeggedStride";

/**
 * Prepare the stride in progress at a time: the last that has started, the
 * first before any has.
 */
export function prepareLeggedStrideDuring<Gait extends string>(
  strides: readonly ILeggedStride<Gait>[],
): (t: number) => ILeggedStride<Gait> {
  const strideBy: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      strides.length,
      (index: number): number => strides[index]!.start,
    );
  return (t: number): ILeggedStride<Gait> =>
    strides[Math.max(0, strideBy(t) - 1)]!;
}
