import type { IAutoMovieLoftChain } from "@automovie/interface";

import { prepareSegment } from "../../keyframes/keyframeSearch/prepareSegment";

/** Locate the right-hand interval, clamping to the end spans for cap queries. */
export function locateLayerBracket(
  layers: readonly IAutoMovieLoftChain.ILayer[],
  station: number,
): [number, number] {
  const lo: number = prepareSegment(
    layers.length,
    (index: number): number => layers[index]!.y,
    "next",
  )(station);
  return [lo, Math.min(lo + 1, layers.length - 1)];
}
