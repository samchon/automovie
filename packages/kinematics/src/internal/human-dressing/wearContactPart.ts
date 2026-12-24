import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

export function wearContactPart(
  rig: IRig,
  bone: Bone,
): Reader.IContact["part"] | undefined {
  for (
    let link: Bone | null | undefined = bone;
    link;
    link = rig.parents.get(link)
  ) {
    if (link === "hips") return "seat";
    if (link === "upperChest") return "chest";
    if (link === "head" || link === "chest" ||
        link === "leftHand" || link === "rightHand" || link === "leftFoot" || link === "rightFoot" ||
        link === "leftLowerArm" || link === "rightLowerArm" || link === "leftUpperArm" || link === "rightUpperArm" ||
        link === "leftLowerLeg" || link === "rightLowerLeg" || link === "leftUpperLeg" || link === "rightUpperLeg")
      return link;
  }
  return undefined;
}
