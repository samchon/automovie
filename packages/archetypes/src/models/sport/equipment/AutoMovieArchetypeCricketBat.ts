import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createCricketBatArchetype } from "../../../internal/sport-implements/createCricketBatArchetype";
import type { AutoMovieArchetypeStick } from "./AutoMovieArchetypeStick";

/** Canonical producer and authoring contract for CricketBat. */
export namespace AutoMovieArchetypeCricketBat {
  /**
   * A cricket bat with a flat blade and two-hand handle grip.
   *
   * The bat stands on its toe with the handle along +Y and the blade face
   * toward +Z.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands.
   * @param seed Supply a seed for any unfixed choices or measurements.The seed for free dimensions. Supply a seed for unfixed measurements.
   * @returns The model declaration.

   */
  export function create(
    params: AutoMovieArchetypeCricketBat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCricketBat.Affordance,
    AutoMovieArchetypeStick.Dimension
  > {
    return createCricketBatArchetype(params, seed);
  }
  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "depth" | "head" | "length" | "mass" | "width";

  /**
   * The affordance ids:
   *
   * - `blade`: the middle of the blade's flat `+Z` face, where a stroke meets the
   *   ball. Its `+Y` points out of the face along `+Z` and its `+X` across the
   *   blade along the model's `+X`. The contact is the blade's width across and
   *   the blade's length (`head`) from toe to shoulder.
   * - `grip`: the whole round handle from the blade's shoulder to the handle's
   *   top, held by both hands. Its frame sits on the handle's axis at the run's
   *   middle, with `+X` up the handle and `+Y` toward `+Z`, the face's side.
   *   The handle is round, so any turn about it is the same grasp.
   */
  export type Affordance = "blade" | "grip";

  /** The identifier and overrides available within this profile. */
  export type IParams = { location: IAutoMovieCompilerLocation; mass: number; handleDiameter: number; } & Pick<
    AutoMovieArchetypeStick.IMeasurements,
    "id" | "length" | "head" | "width" | "depth" | "mass"
  >;
}
