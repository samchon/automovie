import { AutoMovieGeometryMotionSampling as Sampling } from "@automovie/geometry";

import type { ILayerSpan } from "./ILayerSpan";
import { layerShare } from "./layerShare";

/**
 * How far a carriage is worn at a film second, from 0 to 1.
 *
 * @param span The time it is worn.
 * @param blend Seconds over which it comes in from the start. Absent: it is there at once.
 */
export function carriageShare(
  span: Pick<ILayerSpan, "start" | "end" | "fade">,
  blend: number | undefined,
  second: number,
): number {
  const present: number = layerShare(span, second);
  return blend === undefined
    ? present
    : present * Sampling.prepareMinimumJerk().share((second - span.start) / blend);
}
