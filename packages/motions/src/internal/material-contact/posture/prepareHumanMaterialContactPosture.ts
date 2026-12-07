import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type { IHumanMaterialContactSite } from "../geometry/IHumanMaterialContactSite";
import { prepareHumanMaterialContactBody } from "../geometry/prepareHumanMaterialContactBody";

/**
 * Bind the shaped face and the body's collider demand before posing them.
 */
export function prepareHumanMaterialContactPosture(
  body: IAutoMovieMotionHumanBody,
  site: IHumanMaterialContactSite,
  names: readonly AutoMovieHumanoidBone[] = body.colliders.bones,
  contact: ReturnType<IHumanMaterialContactSite["prepareContact"]> = site.prepareContact(),
): (
  posture: IAutoMovieMotionHumanPosture,
  frame: IAutoMovieRigidTransform,
) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
  const bones: IHumanPoseBones = preparePoseBones(body, names);
  const material: ReturnType<typeof prepareHumanMaterialContactBody> =
    prepareHumanMaterialContactBody(body, names, contact);
  const resolve = prepareResolveHumanPosture(body);
  return (posture, frame) => material(bones(resolve(posture).pose), frame);
}
