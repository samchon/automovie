import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";
import { ArmourLimb } from "../internal/costume-fittings/ArmourLimb";
import { CostumeConstruction } from "../internal/costume-fittings/CostumeConstruction";

/** Public operations for Auto Movie Archetype Costume Gauntlet. */
export namespace AutoMovieArchetypeCostumeGauntlet {
  /**
   * Worn gauntlet costume.
   *
   * A segmented costume piece registered to the chosen hand through its wear
   * frame.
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
    params: AutoMovieArchetypeCostumeGauntlet.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCostumeGauntlet.Affordance,
    AutoMovieArchetypeCostumeGauntlet.Dimension
  > {
    return CostumeConstruction("gauntlet", params, seed, ArmourLimb);
  }

  /**
   * The catalogued gauntlets, each the Metropolitan Museum object of that id:
   * `met23255`, `met23256` and `met23199`.
   */
  export type Model = "met23255" | "met23256" | "met23199";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "depth" | "height" | "mass" | "thickness" | "width";

  /**
   * The affordance id `wear`: the centre of the hand the gauntlet covers, an
   * unrotated socket at the model's origin with `+Y` along the hand, where the
   * piece rides the chosen hand's bone.
   */
  export type Affordance = "wear";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeArmour.IParams,
    "id" | "thickness" | "measure"
  > {
    /** A model from this form's catalogue. */
    model?: Model;
  }
}
