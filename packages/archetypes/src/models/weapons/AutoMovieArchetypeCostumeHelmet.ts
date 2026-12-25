import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { COSTUME_HELMET_KINDS } from "../../internal/costume-fittings/COSTUME_HELMET_KINDS";
import { createCostumeHelmetArchetype } from "../../internal/costume-fittings/createCostumeHelmetArchetype";
import { type AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";

/** Declares a helmet that is worn as costume. */
export namespace AutoMovieArchetypeCostumeHelmet {
  /**
   * Worn helmet costume.
   *
   * The piece keeps its existing open, closed or brimmed helmet cavity and is
   * fixed at its wear frame on the head.
   *
   * @param params The scene id and optional measurements and model choice of
   *   this costume.
   * @param seed Resolves omitted settings.
   * @returns The model declaration for the selected profile.
   */
  export function create(
    params: AutoMovieArchetypeCostumeHelmet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCostumeHelmet.Affordance,
    AutoMovieArchetypeCostumeHelmet.Dimension
  > {
    return createCostumeHelmetArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = AutoMovieArchetypeArmour.Dimension;

  /**
   * The affordance id `wear`: the centre of the head the helmet covers, an
   * unrotated socket at the model's origin with `+Y` up, where the piece rides
   * the wearer's head bone.
   *
   * `visor` raises the visor of a model that has one, `met25388` or `met26508`.
   * No helmet has the family's other ids.
   */
  export type Affordance = AutoMovieArchetypeArmour.Affordance;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = COSTUME_HELMET_KINDS;

  /** The selected profile within this form. */
  export type Kind = "openHelmet" | "closedHelmet" | "brimmedHelmet";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeArmour.IParams,
    "id" | "location" | "measure" | "wearer" | "frame" | "side" | "thickness" | "pad" | "depth" | "glance" | "build" | "colors"
  > {
    /** The profile with the required outline. */
    kind: Kind;
    /** A model from this form's catalogue. */
    model?:
      | "met26453"
      | "met25388"
      | "met23232"
      | "met26508"
      | "met26512"
      | "met21972";
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
