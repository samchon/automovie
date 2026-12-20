import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createIceSkateArchetype } from "../../../internal/sport-implements/createIceSkateArchetype";

/** Public operations for Auto Movie Archetype Ice Skate. */
export namespace AutoMovieArchetypeIceSkate {
  /**
   * One coarse hockey skate, resting on the runner with the toe toward +Z. Its
   * intended foot length and runner length are from the CCM 2016 size guide.
   * The boot, holder and steel cross section use provisional outer dimensions.
   * https://www.iceglace.com/catalogues/Catalogue_ICE_CCM_2016.pdf
   *
   * @param params The scene id and optional mass in kilograms.
   * @param seed Supply a seed for any unfixed choices or measurements.Draws the mass if the author leaves it open.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeIceSkate.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeIceSkate.Affordance, "mass"> {
    return createIceSkateArchetype(params, seed);
  }

  /**
   * The affordance ids, each an unrotated socket frame with `+Y` up:
   *
   * - `boot`: the top of the boot's sole under the heel, a quarter of the foot's
   *   length behind the boot's middle, where the wearer's foot seats.
   * - `blade`: the runner's lowest line at its middle, the model's origin, where
   *   the skate meets the ice.
   * - `leftEdge`, `rightEdge`: the runner's two lower edges at its middle, half
   *   the steel's thickness to `+X` and `-X`, the left and right of a skater
   *   facing the toe; a skater carves on one of them.
   */
  export type Affordance = "boot" | "blade" | "leftEdge" | "rightEdge";

  /** A scene id and optional fixed mass in kilograms. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    mass: number;
    width: number;
    sole: number;
    collar: number;
    holder: number;
    steel: number;
    thickness: number;
    /** Scene id, unique when staging more than one skate. */
    id?: string;

    }
}
