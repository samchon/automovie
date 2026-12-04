import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type {
  IHumanColliderDistanceRead as IDistance,
} from "./IHumanColliderDistanceRead";
import type {
  IHumanColliderDistanceShapes as IShapes,
} from "./IHumanColliderDistanceShapes";
import type {
  IHumanColliderPlacementPlaced,
} from "../../posture/internal/IHumanColliderPlacementPlaced";
import {
  prepareHumanPlacedColliderDistance,
} from "./prepareHumanPlacedColliderDistance";

function prepareDistance(
  placements: readonly IHumanColliderPlacementPlaced<IShapes>[],
): IDistance {
  const distance = prepareHumanPlacedColliderDistance(
    placements,
    (metres, bone): IAutoMovieMotionHumanColliders.IDistance => ({
      distance: metres,
      bone,
    }),
  );
  return (
    a,
    b,
    taper,
    widest = taper === undefined ? 0 : Math.max(taper[0], taper[1]),
  ) => distance(a, b, taper, widest);
}

export { prepareDistance as prepareHumanColliderPartDistance };
