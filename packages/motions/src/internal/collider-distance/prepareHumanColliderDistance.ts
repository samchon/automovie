import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type {
  IHumanColliderDistanceRead as IDistance,
} from "./IHumanColliderDistanceRead";
import type {
  IHumanColliderDistanceShapes as IShapes,
} from "./IHumanColliderDistanceShapes";
import type {
  IHumanColliderPlacementPlaced,
} from "../collider-placement/IHumanColliderPlacementPlaced";
import {
  prepareHumanColliderDistanceShape,
} from "./prepareHumanColliderDistanceShape";
import {
  prepareHumanColliderPartDistance as prepareDistance,
} from "./prepareHumanColliderPartDistance";

/**
 * Distance queries on a placement whose shapes are first given with its pose.
 */
export function prepareHumanColliderDistance(
  placements: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): IDistance {
  return prepareDistance(
    placements.map(
      (placement): IHumanColliderPlacementPlaced<IShapes> => ({
        ...placement,
        prepared: placement.shapes.map(prepareHumanColliderDistanceShape),
      }),
    ),
  );
}
