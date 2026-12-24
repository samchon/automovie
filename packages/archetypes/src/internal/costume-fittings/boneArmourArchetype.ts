import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { ARMOUR_FORMS } from "./ARMOUR_FORMS";
import { armourBone } from "./armourBone";

/** Name the bone a kind of armour covers, a limb piece on the stated side. */
export function boneArmourArchetype(
  ...[kind, side]:
    | [
        kind: AutoMovieArchetypeArmour.LimbKind,
        side: "left" | "right",
      ]
    | [
        kind: Exclude<
          AutoMovieArchetypeArmour.Kind,
          AutoMovieArchetypeArmour.LimbKind
        >,
      ]
): AutoMovieHumanoidBone {
  return armourBone(ARMOUR_FORMS[kind], side ?? "left");
}
