import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { ARMOUR_MODELS } from "../../internal/costume-fittings/ARMOUR_MODELS";
import { createCostumeVambraceArchetype } from "../../internal/costume-fittings/createCostumeVambraceArchetype";
import { type AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";

/** Declares a vambrace that is worn as costume. */
export namespace AutoMovieArchetypeCostumeVambrace {
  /**
   * Worn forearm costume.
   *
   * A hollow costume shell registered to a lower-arm segment by the wear frame.
   *
   * @param params The scene id and optional measurements and model choice of
   *   this costume.
   * @param seed Resolves omitted settings.
   * @returns The model declaration for the selected profile.
   */
  export function create(
    params: AutoMovieArchetypeCostumeVambrace.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCostumeVambrace.Affordance,
    AutoMovieArchetypeCostumeVambrace.Dimension
  > {
    return createCostumeVambraceArchetype(params, seed);
  }

  /**
   * The catalogued vambraces, each the Metropolitan Museum object of that id:
   * `met24896` and `met35850`.
   */
  export type Model = keyof typeof ARMOUR_MODELS.vambrace;

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = AutoMovieArchetypeArmour.Dimension;

  /**
   * The affordance id `wear`: the centre of the forearm the vambrace covers, an
   * unrotated socket at the model's origin with `+Y` up the forearm, where the
   * piece rides the forearm's bone.
   *
   * `open` swings the back half from the arm's outer side. A vambrace has none of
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
    model: kindsOf<Model>(ARMOUR_MODELS.vambrace),
  } as const;
}
