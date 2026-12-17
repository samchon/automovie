import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
} from "@automovie/interface";

import type { IPrepareHumanKeyedSupportContactSurface as ISurface } from "./IPrepareHumanKeyedSupportContactSurface";

export function prepareHumanKeyedSupportContactBodyPart(
  region: AutoMovieHumanoidRegion,
  bone: AutoMovieHumanoidBone,
): ISurface["part"] {
  if (bone === "hips")
    return /[Bb]ack|yoke|kidney/.test(region) ? "back" : "seat";
  if (bone === "spine" || bone === "chest" || bone === "upperChest")
    return /[Bb]ack|yoke|kidney/.test(region) ? "back" : "chest";
  if (bone === "head" || bone === "neck") return "head";
  const side: "left" | "right" = bone.startsWith("left") ? "left" : "right";
  if (bone.endsWith("Foot") || bone.endsWith("Toes")) return `${side}Foot`;
  if (bone.endsWith("UpperLeg")) return `${side}UpperLeg`;
  if (bone.endsWith("LowerLeg")) return `${side}LowerLeg`;
  if (bone.endsWith("LowerArm")) return `${side}LowerArm`;
  if (bone.endsWith("UpperArm") || bone.endsWith("Shoulder"))
    return `${side}UpperArm`;
  return `${side}Hand`;
}
