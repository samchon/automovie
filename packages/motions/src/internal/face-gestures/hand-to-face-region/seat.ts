import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "../../collider-placement/IHumanColliderPlacementPlaced";
import type { ISeat } from "./ISeat";
import type { Place } from "./Place";

/**
 * The normal a flat face rests on at a place, on the first placed segment of the
 * region's bone; the place's own, normalized, where none is placed.
 */
export function seat(
  place: Place,
  part: IHumanColliderPlacementPlaced<ISeat> | undefined,
): IAutoMovieVector3 {
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    place.normal,
  );
  return part === undefined ? normal : part.prepared(place, part.pose, normal);
}
