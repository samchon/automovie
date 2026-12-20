import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import { FEEDING_BOTTLE_UNITS } from "../../../internal/container-geometry/FEEDING_BOTTLE_UNITS";
import { createFeedingBottleArchetype } from "../../../internal/container-geometry/createFeedingBottleArchetype";

/** An infant's bottle with a teat. */
export namespace AutoMovieArchetypeFeedingBottle {
  /**
   * A feeding bottle with a teat. Its origin is the base's centre, `+Y` up the
   * bottle to the teat. `grip` is the barrel a hand holds; `teat` the teat's
   * tip, facing `+Y`, which goes to an infant's mouth.
   *
   * @param params Source, identity, filled mass and barrel and teat measurements.
   * @param seed Optional draw identity. All measurements are supplied.
   * @returns A model declaration with grip and feeding sites.
   */
  export function create(
    params: AutoMovieArchetypeFeedingBottle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFeedingBottle.Affordance,
    AutoMovieArchetypeFeedingBottle.Dimension
  > {
    return createFeedingBottleArchetype(params, seed);
  }

  /**
   * The affordance ids. The bottle stands on its base's centre with the teat up
   * `+Y`:
   *
   * - `grip`: the barrel, the bottle's `height` less the teat length, a handle one hand
   *   holds in a power grip across its diameter. Its frame sits on the axis halfway
   *   up the barrel, with `+X` up the bottle and `+Y` toward `-Z`; any turn
   *   about it is the same grasp.
   * - `teat`: the teat's tip at the bottle's `height`, an unrotated socket with
   *   `+Y` up that goes to an infant's mouth.
   */
  export type Affordance = "grip" | "teat";

  /** Overall spans and exposed teat spans in metres, loaded and teat masses in kilograms. */
  export type Dimension = "height" | "diameter" | "teatLength" | "teatDiameter" | "mass" | "teatMass";

  /** Scene identity and fixed dimensions. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    /** Scene subject id. */
    id?: string;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FEEDING_BOTTLE_UNITS;
}
