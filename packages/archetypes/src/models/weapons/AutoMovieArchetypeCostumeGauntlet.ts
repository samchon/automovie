import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { ARMOUR_MODELS } from "../../internal/costume-fittings/ARMOUR_MODELS";
import { createCostumeGauntletArchetype } from "../../internal/costume-fittings/createCostumeGauntletArchetype";
import { type AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";

/** Declares a gauntlet that is worn as costume. */
export namespace AutoMovieArchetypeCostumeGauntlet {
  /**
   * Worn gauntlet costume.
   *
   * A segmented costume piece registered to the chosen hand through its wear
   * frame: a cuff at the wrist end, `+Y`, the back of the hand, mitten fingers
   * down to their tip and a thumb on the `+Z` side. Its finger parts map to
   * their finger bones through `AutoMovieArchetypeArmour.FINGERS`.
   *
   * @param params The scene id and optional measurements and model choice of
   *   this costume.
   * @param seed Resolves omitted settings.
   * @returns The model declaration for the selected profile.
   */
  export function create(
    params: AutoMovieArchetypeCostumeGauntlet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCostumeGauntlet.Affordance,
    AutoMovieArchetypeCostumeGauntlet.Dimension
  > {
    return createCostumeGauntletArchetype(params, seed);
  }

  /**
   * The catalogued gauntlets, each the Metropolitan Museum object of that id:
   * `met23255`, `met23256` and `met23199`.
   */
  export type Model = keyof typeof ARMOUR_MODELS.gauntlet;

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = AutoMovieArchetypeArmour.Dimension;

  /**
   * The affordance id `wear`: the centre of the hand the gauntlet covers, an
   * unrotated socket at the model's origin with `+Y` along the hand, where the
   * piece rides the chosen hand's bone.
   *
   * `fingers` and `thumb` bend the mitten and the thumb toward the palm. A
   * gauntlet has none of the family's other ids.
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
    model: kindsOf<Model>(ARMOUR_MODELS.gauntlet),
  } as const;
}
