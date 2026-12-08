import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { refuseCostumeArmour } from "./refuseCostumeArmour";

/**
 * Refuse a body that lacks a joint the slot's segment reads.
 */
export function missingCostumeArmour(bone: AutoMovieHumanoidBone): AutoMovieArchetypeRefusal {
  return refuseCostumeArmour(
    "body",
    bone,
    "supply the wearer's canonical rigged body",
  );
}
