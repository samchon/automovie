import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";
import { ArmourHelmet } from "../internal/costume-fittings/ArmourHelmet";
import { CostumeConstruction } from "../internal/costume-fittings/CostumeConstruction";
import { CostumeHelmetRecipe } from "../internal/costume-fittings/CostumeHelmetRecipe";

/** Public operations for Auto Movie Archetype Costume Helmet. */
export namespace AutoMovieArchetypeCostumeHelmet {
  /**
   * Worn helmet costume.
   *
   * The piece keeps its existing open, closed or brimmed helmet cavity and is
   * fixed at its wear frame on the head.
   *
   * @param params The scene id and optional measurements and model choice of
   *   this costume.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeCostumeHelmet.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCostumeHelmet.Affordance,
    AutoMovieArchetypeCostumeHelmet.Dimension
  > {
    const kind: AutoMovieArchetypeCostumeHelmet.Kind = params.kind;
    return CostumeConstruction(kind, params, seed, ArmourHelmet);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "depth"
    | "height"
    | "mass"
    | "pad"
    | "thickness"
    | "width";

  /**
   * The affordance id `wear`: the centre of the head the helmet covers, an
   * unrotated socket at the model's origin with `+Y` up, where the piece rides
   * the wearer's head bone.
   */
  export type Affordance = "wear";

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = CostumeHelmetRecipe.KINDS;

  /** The selected profile within this form. */
  export type Kind = "openHelmet" | "closedHelmet" | "brimmedHelmet";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeArmour.IParams,
    "id" | "pad" | "thickness" | "measure"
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
}
