import {
  AutoMovieBodyRegion,
  AutoMovieHumanoidBone,
  IAutoMovieMotion,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { ICarriedContent } from "./ICarriedContent";

/**
 * The channels one clip carries after its region mask.
 */
export function carriedContent(
  motion: IAutoMovieMotion | null,
  region: AutoMovieBodyRegion,
  layered: boolean,
): ICarriedContent {
  const allowed: AutoMovieHumanoidBone[] = [
    ...AutoMovieEngineKinematics.bodyRegionBones(region),
  ];
  const content: ICarriedContent = {
    bones: new Set(),
    expression: false,
    root: false,
  };
  if (motion === null) return content;
  for (const keyframe of motion.keyframes) {
    for (const joint of keyframe.pose.joints)
      if (allowed.includes(joint.bone)) content.bones.add(joint.bone);
    if (
      keyframe.pose.root !== null &&
      (!layered || region === "lowerBody" || region === "fullBody")
    )
      content.root = true;
    if (keyframe.expression !== null && region === "face")
      content.expression = true;
  }
  return content;
}
