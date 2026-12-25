import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { createCostumeMailArchetype } from "../../internal/costume-fittings/createCostumeMailArchetype";
import { type AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";

/** Declares a mail shirt that is worn as costume. */
export namespace AutoMovieArchetypeCostumeMail {
  /**
   * Worn mail costume.
   *
   * A costume shirt round the torso with openings for the neck and the arms, without
   * sleeves. It rests on the shoulders and moves with the trunk. Only a `build.mail`
   * makes it hang limp below the arm openings.
   *
   * @param params The scene id and optional measurements and model choice of
   *   this costume.
   * @param seed Resolves omitted settings.
   * @returns The model declaration for the selected profile.
   */
  export function create(
    params: AutoMovieArchetypeCostumeMail.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCostumeMail.Affordance,
    AutoMovieArchetypeCostumeMail.Dimension
  > {
    return createCostumeMailArchetype(params, seed);
  }

  /**
   * The catalogued mail shirts, each the Metropolitan Museum object of that id:
   * `met34324`, `met22415`, `met633538` and `met27635`.
   */
  export type Model = "met34324" | "met22415" | "met633538" | "met27635";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms. The `thickness` is derived: the solid steel sheet of the
   * shirt's mass over its torso.
   */
  export type Dimension = AutoMovieArchetypeArmour.Dimension;

  /**
   * The affordance ids. A mail shirt has none of the family's others.
   *
   * - `wear`: the centre of the torso the mail shirt covers, an unrotated socket at
   *   the model's origin with `+Y` up the torso, where the piece rides the torso's bone.
   * - `frontYoke`, `backYoke`: the lower edges of what rests on the shoulders, from
   *   which the rest hangs.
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
    model: kindsOf<Model>({
      met34324: true,
      met22415: true,
      met633538: true,
      met27635: true,
    }),
  } as const;
}
