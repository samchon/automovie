import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createCostumeMailArchetype } from "../../internal/costume-fittings/createCostumeMailArchetype";
import { type AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";

/** Declares a mail shirt that is worn as costume. */
export namespace AutoMovieArchetypeCostumeMail {
  /**
   * Worn mail costume.
   *
   * A torso-mounted costume shirt with a cavity, arm openings and existing wear
   * frame; it covers the torso only, since one rigid shell on the chest cannot
   * move sleeves with the arms.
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
   * The affordance id `wear`: the centre of the torso the mail shirt covers, an
   * unrotated socket at the model's origin with `+Y` up the torso, where the
   * piece rides the torso's bone.
   *
   * A mail shirt has none of the family's other ids.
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
}
