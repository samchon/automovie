import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

export function wearContactPart(rig: IRig, bone: Bone): Reader.IContact["part"] | undefined {
  for (let link: Bone | null | undefined = bone; link; link = rig.parents.get(link)) {
    switch (link) {
      case "head":
      case "chest":
      case "leftHand":
      case "rightHand":
      case "leftFoot":
      case "rightFoot":
      case "leftLowerArm":
      case "rightLowerArm":
      case "leftUpperArm":
      case "rightUpperArm":
      case "leftLowerLeg":
      case "rightLowerLeg":
      case "leftUpperLeg":
      case "rightUpperLeg":
        return link;
      case "upperChest": return "chest";
      case "hips": return "seat";
    }
  }
  return undefined;
}
