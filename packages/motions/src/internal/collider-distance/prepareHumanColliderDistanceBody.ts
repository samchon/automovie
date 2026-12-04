import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type {
  IHumanColliderDistanceRead as IDistance,
} from "./IHumanColliderDistanceRead";
import type {
  IHumanColliderDistanceShapes as IShapes,
} from "./IHumanColliderDistanceShapes";
import {
  prepareHumanColliderDistanceShape,
} from "./prepareHumanColliderDistanceShape";
import {
  prepareHumanColliderPartDistance as prepareDistance,
} from "./prepareHumanColliderPartDistance";
import {
  prepareHumanColliderPlacementPlace,
} from "../../posture/internal/prepareHumanColliderPlacementPlace";

/*
 * Keep each body's segment geometry with its placement, even when missing
 * bones leave some segments out.
 */
export function prepareHumanColliderDistanceBody(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => IDistance {
  const place = prepareHumanColliderPlacementPlace(
    body.colliders.segments,
    ({ shapes }): IShapes => shapes.map(prepareHumanColliderDistanceShape),
  );
  return (bones: IAutoMovieResolvedBones): IDistance =>
    prepareDistance(place(bones));
}
