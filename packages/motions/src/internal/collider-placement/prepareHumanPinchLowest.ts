import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { HumanPinchShapeSpan } from "./HumanPinchShapeSpan";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";

/** How far the hand's lowest collider point stands from the pads' middle along a
 * direction. */
export function prepareHumanPinchLowest(
  placed: readonly IHumanColliderPlacementPlaced<HumanPinchShapeSpan[]>[],
  middle: IAutoMovieVector3,
): (along: IAutoMovieVector3) => number {
  return (along: IAutoMovieVector3): number => {
    let least: number = Infinity;
    for (const { pose, prepared } of placed)
      for (const span of prepared)
        least = Math.min(least, span(pose, along)[0]);
    return least - AutoMovieEngineVector3.dot(middle, along);
  };
}
