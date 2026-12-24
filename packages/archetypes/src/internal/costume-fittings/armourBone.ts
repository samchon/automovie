import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { ARMOUR_SEGMENTS } from "./ARMOUR_SEGMENTS";

/** The bone a form of armour covers, a limb piece on the stated side. */
export function armourBone(
  form: AutoMovieArchetypeArmour.IForm,
  side: "left" | "right",
): AutoMovieHumanoidBone {
  switch (form.shell) {
    case "dome":
    case "brimmed":
      return "head";
    case "trunk":
      return "chest";
    case "limb":
      return `${side}${ARMOUR_SEGMENTS[form.segment].bone}`;
  }
}
