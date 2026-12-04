import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";

/** Chooses the covered bone by kind, using the left side for omitted limb sides. */
export function boneArmourArchetype(
  kind: AutoMovieArchetypeArmour.Kind,
  side: "left" | "right" = "left",
): AutoMovieHumanoidBone {
  if (
    kind === "openHelmet" ||
    kind === "closedHelmet" ||
    kind === "brimmedHelmet"
  )
    return "head";
  if (kind === "cuirass" || kind === "mail") return "chest";
  if (kind === "gauntlet") return side === "left" ? "leftHand" : "rightHand";
  if (kind === "vambrace")
    return side === "left" ? "leftLowerArm" : "rightLowerArm";
  return side === "left" ? "leftLowerLeg" : "rightLowerLeg";
}
