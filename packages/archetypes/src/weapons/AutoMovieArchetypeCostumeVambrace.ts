import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";
import { ArmourLimb } from "../internal/costume-fittings/ArmourLimb";
import { CostumeConstruction } from "../internal/costume-fittings/CostumeConstruction";

/** Public operations for Auto Movie Archetype Costume Vambrace. */
export namespace AutoMovieArchetypeCostumeVambrace {
  /**
   * Worn forearm costume.
   *
   * A hollow costume shell registered to a lower-arm segment by the wear frame.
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
    params: AutoMovieArchetypeCostumeVambrace.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCostumeVambrace.Affordance,
    AutoMovieArchetypeCostumeVambrace.Dimension
  > {
    return CostumeConstruction("vambrace", params, seed, ArmourLimb);
  }

  /**
   * The catalogued vambraces, each the Metropolitan Museum object of that id:
   * `met24896` and `met35850`.
   */
  export type Model = "met24896" | "met35850";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "depth" | "height" | "mass" | "thickness" | "width";

  /**
   * The affordance id `wear`: the centre of the forearm the vambrace covers, an
   * unrotated socket at the model's origin with `+Y` up the forearm, where the
   * piece rides the forearm's bone.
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
