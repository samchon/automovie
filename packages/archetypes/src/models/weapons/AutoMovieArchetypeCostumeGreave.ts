import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { ARMOUR_MODELS } from "../../internal/costume-fittings/ARMOUR_MODELS";
import { createCostumeGreaveArchetype } from "../../internal/costume-fittings/createCostumeGreaveArchetype";
import { type AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";

/** Declares a greave that is worn as costume. */
export namespace AutoMovieArchetypeCostumeGreave {
  /**
   * Worn lower-leg costume.
   *
   * A hollow costume shell registered to a lower-leg segment by the wear frame.
   *
   * @param params The scene id and optional measurements and model choice of
   *   this costume.
   * @param seed Resolves omitted settings.
   * @returns The model declaration for the selected profile.
   */
  export function create(
    params: AutoMovieArchetypeCostumeGreave.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCostumeGreave.Affordance,
    AutoMovieArchetypeCostumeGreave.Dimension
  > {
    return createCostumeGreaveArchetype(params, seed);
  }

  /**
   * The catalogued greaves, each the Metropolitan Museum object of that id:
   * `met22970` and `met22276`.
   */
  export type Model = keyof typeof ARMOUR_MODELS.greave;

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = AutoMovieArchetypeArmour.Dimension;

  /**
   * The affordance id `wear`: the centre of the lower leg the greave covers, an
   * unrotated socket at the model's origin with `+Y` up the shin, where the
   * piece rides the lower leg's bone.
   *
   * `open` swings the back half from the leg's outer side. A greave has none of
   * the family's other ids.
   */
  export type Affordance = AutoMovieArchetypeArmour.Affordance;

  /** The model identity, dimensions and this form's catalogue choices. */
  export type IParams = Pick<
    AutoMovieArchetypeArmour.IParams,
    "id" | "location" | "measure" | "frame" | "thickness" | "pad" | "depth" | "glance" | "build" | "colors"
  > &
    AutoMovieArchetypeArmour.ILimbWear & {
      /** A model from this form's catalogue. */
      model?: Model;
    };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(ARMOUR_MODELS.greave),
  } as const;
}
