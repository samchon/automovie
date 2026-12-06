import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IPrepareWalkStationStretch as IStretch } from "./IPrepareWalkStationStretch";

/**
 * The second at which a plan has travelled a length.
 */
export function prepareWalkStationSecondAt(
  way: readonly IStretch[],
): (length: number) => number {
  const reached: (length: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      way.length - 1,
      (index: number): number => way[index]!.to,
    );
  return (length: number): number => {
    const { start, end, from, to }: IStretch = way[reached(length)]!;
    const span: number = to - from;
    return (
      start +
      (span < 1e-12 ? 0 : Math.min(1, (length - from) / span)) * (end - start)
    );
  };
}
