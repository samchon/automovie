import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { HORSE_BODY } from "../../internal/templates/equid/quadruped-anatomy/HORSE_BODY";
import type { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";
import { declareHorsePart } from "../../internal/templates/equid/animal-parts/declareHorsePart";
import { HORSE_REFERENCE } from "../../internal/templates/equid/animal-parts/HORSE_REFERENCE";

/** A horse of its author's measures, bare or under tack. */
export namespace AutoMovieArchetypeHorse {
  export const ARCHETYPE = "horse";
  /** Coarse staging rig. Select it explicitly when individual anatomy is unnecessary. */
  export const BODY: AutoMovieArchetypeEquid.IBody["body"] = HORSE_BODY;

  export type IParams = AutoMovieArchetypeEquid.IParams;


  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = HORSE_REFERENCE;

  /** What an author may state of a horse that is one part. */
  export type IPartParams = AutoMovieArchetypeEquid.IPartParams;

  /**
   * Declare a horse as one part, as `AutoMovieArchetypeEquid.part` does, at the sizes of
   * {@link REFERENCE} where its author states none.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHorsePart(params);
  }
}
