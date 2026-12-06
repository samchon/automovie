import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { COSTUME_ARMOUR_PIECES } from "./COSTUME_ARMOUR_PIECES";

/** Chooses the covered bone by kind, using the left side for omitted limb sides. */
export function boneArmourArchetype(
  kind: AutoMovieArchetypeArmour.Kind,
  side: "left" | "right" = "left",
): AutoMovieHumanoidBone {
  if (COSTUME_ARMOUR_PIECES.head.includes(kind)) return "head";
  if (COSTUME_ARMOUR_PIECES.chest.includes(kind)) return "chest";
  if (kind === "gauntlet") return `${side}Hand`;
  if (kind === "vambrace") return `${side}LowerArm`;
  return `${side}LowerLeg`;
}
