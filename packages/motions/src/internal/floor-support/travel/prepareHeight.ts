import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanMaterialContactFloorBones } from "../../material-contact/geometry/prepareHumanMaterialContactFloorBones";

/** The translation that brings the lowest collider surface onto the floor. */
export function prepareHeight(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => number {
  const floor = prepareHumanMaterialContactFloorBones(
    body,
    body.colliders.bones,
  );
  return (bones: IAutoMovieResolvedBones): number => {
    const hit = floor(bones, 0);
    if (hit === undefined)
      throw new Error("A roll needs a body with floor colliders");
    return -hit.clearance;
  };
}
