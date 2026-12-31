import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { PONY_RECIPE_MEASURES } from "../../internal/templates/equid/quadruped-anatomy/PONY_RECIPE_MEASURES";
import type { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";
import { declarePonyPart } from "../../internal/templates/equid/animal-parts/declarePonyPart";
import { PONY_REFERENCE } from "../../internal/templates/equid/animal-parts/PONY_REFERENCE";

/** A pony of its author's measures, bare or under tack. */
export namespace AutoMovieArchetypePony {
  export const ARCHETYPE = "pony";
  /** Brooks et al. cohort means. Mass and limb proportions remain independent. */
  export const MEASURES = PONY_RECIPE_MEASURES;
  export type Breed = keyof typeof MEASURES;
  export type IParams = AutoMovieArchetypeEquid.IParams;


  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = PONY_REFERENCE;

  /** What an author may state of a pony that is one part. */
  export type IPartParams = AutoMovieArchetypeEquid.IPartParams;

  /**
   * Declare a pony as one part, as `AutoMovieArchetypeEquid.part` does, at the sizes of
   * {@link REFERENCE} where its author states none.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePonyPart(params);
  }
}
