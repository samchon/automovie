import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { ARMOUR_MODELS } from "../../internal/costume-fittings/ARMOUR_MODELS";
import { createCostumeCuirassArchetype } from "../../internal/costume-fittings/createCostumeCuirassArchetype";
import { type AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";

/** Declares a cuirass that is worn as costume. */
export namespace AutoMovieArchetypeCostumeCuirass {
  /**
   * Worn cuirass costume.
   *
   * A chest-mounted display shell with a body-fit cavity and a distinct wear
   * frame.
   *
   * @param params The scene id and optional measurements and model choice of
   *   this costume.
   * @param seed Resolves omitted settings.
   * @returns The model declaration for the selected profile.
   */
  export function create(
    params: AutoMovieArchetypeCostumeCuirass.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCostumeCuirass.Affordance,
    AutoMovieArchetypeCostumeCuirass.Dimension
  > {
    return createCostumeCuirassArchetype(params, seed);
  }

  /**
   * The catalogued cuirasses, each the Metropolitan Museum object of that id:
   * `met22359` and `met23084`.
   */
  export type Model = keyof typeof ARMOUR_MODELS.cuirass;

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = AutoMovieArchetypeArmour.Dimension;

  /**
   * The affordance id `wear`: the centre of the torso the cuirass covers, an
   * unrotated socket at the model's origin with `+Y` up the torso, where the
   * piece rides the torso's bone.
   *
   * `open` swings the breast from the left side. A cuirass has none of the
   * family's other ids.
   */
  export type Affordance = AutoMovieArchetypeArmour.Affordance;

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeArmour.IParams,
    "id" | "location" | "measure" | "wearer" | "frame" | "side" | "thickness" | "pad" | "depth" | "glance" | "build" | "colors"
  > {
    /** A model from this form's catalogue. */
    model?: Model;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(ARMOUR_MODELS.cuirass),
  } as const;
}
