import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";
import { ArmourTorso } from "../internal/costume-fittings/ArmourTorso";
import { CostumeConstruction } from "../internal/costume-fittings/CostumeConstruction";

/** Public operations for Auto Movie Archetype Costume Mail. */
export namespace AutoMovieArchetypeCostumeMail {
  /**
   * Worn mail costume.
   *
   * A torso-mounted costume shirt with a cavity, sleeve openings and existing
   * wear frame.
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
    params: AutoMovieArchetypeCostumeMail.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCostumeMail.Affordance,
    AutoMovieArchetypeCostumeMail.Dimension
  > {
    return CostumeConstruction("mail", params, seed, ArmourTorso);
  }

  /**
   * The catalogued mail shirts, each the Metropolitan Museum object of that id:
   * `met34324`, `met22415`, `met633538` and `met27635`.
   */
  export type Model = "met34324" | "met22415" | "met633538" | "met27635";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /**
   * The affordance id `wear`: the centre of the torso the mail shirt covers, an
   * unrotated socket at the model's origin with `+Y` up the torso, where the
   * piece rides the torso's bone.
   */
  export type Affordance = "wear";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeArmour.IParams,
    "id" | "measure"
  > {
    /** A model from this form's catalogue. */
    model?: Model;
  }
}
