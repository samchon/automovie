import { AutoMovieGeometryMotionSampling as Sampling } from "@automovie/geometry";

import type { ILayerSpan } from "./ILayerSpan";

/** How far a layer is in at a film second: 0 outside its window, 1 between its fades. */
export function layerShare(
  { start, end, fade }: Pick<ILayerSpan, "start" | "end" | "fade">,
  second: number,
): number {
  if (second < start || second > end) return 0;
  if (fade === 0) return 1;
  // The window holds both fades, so at most one of them runs.
  return Sampling.prepareMinimumJerk().share(
    Math.min(second - start, end - second) / fade,
  );
}
