import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/** Name the bone a kind of armour covers, the left one for an omitted side. */
export function boneArmourArchetype(
  kind: AutoMovieArchetypeArmour.Kind,
  side: "left" | "right" = "left",
): AutoMovieHumanoidBone {
  switch (kind) {
    case "openHelmet":
    case "closedHelmet":
    case "brimmedHelmet":
      return "head";
    case "cuirass":
    case "mail":
      return "chest";
    case "gauntlet":
      return `${side}Hand`;
    case "vambrace":
      return `${side}LowerArm`;
    case "greave":
      return `${side}LowerLeg`;
  }
}
