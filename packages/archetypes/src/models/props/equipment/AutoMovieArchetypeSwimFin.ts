import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SWIM_FIN_REFERENCE } from "../../../internal/wearable-geometry/SWIM_FIN_REFERENCE";
import { SWIM_FIN_UNITS } from "../../../internal/wearable-geometry/SWIM_FIN_UNITS";
import { createSwimFinArchetype } from "../../../internal/wearable-geometry/createSwimFinArchetype";

/** Constructs the swim fin archetype from its recipe. */
export namespace AutoMovieArchetypeSwimFin {
  /**
   * Build one rubber full-foot swimming fin.
   *
   * The pocket is hollow and stands on the ground: a sole, two sides, a toe, a
   * low wall behind the heel and a roof from the toes to the instep, open behind
   * that for the ankle. The local origin is on the ground 2 cm ahead of the
   * back of the pocket's inside, `+Y` points up, and `+Z` points
   * towards the toe and blade. Mount the foot using the `wear` socket at the
   * ankle. The `blade` surface exposes its width across the foot and depth
   * along the foot in metres. Fin-swimming motion uses their product as the
   * area of one blade.
   *
   * @param params The blade's authored size, the fin's mass and any size of the
   *   foot pocket.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeSwimFin.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSwimFin.Affordance,
    AutoMovieArchetypeSwimFin.Dimension
  > {
    return createSwimFinArchetype(params, seed);
  }

  /* The swim fin's dimensions and socket. */
  /**
   * `wear` mounts the pocket at the ankle. `blade` is the upper blade face.
   * `opening` is where the foot goes in under the roof, `+Y` back out of it.
   */
  export type Affordance = "wear" | "blade" | "opening";

  /** Blade length and width in metres and the mass of one fin in kilograms. */
  export type BladeDimension = "length" | "width" | "mass";

  /**
   * The rest of the fin, metres:
   *
   * - `bladeThickness`: the blade's.
   * - `footLength`, `footWidth`, `footHeight`: the inside of the foot pocket.
   * - `wall`: the pocket's rubber.
   */
  export type ShapeDimension =
    | "bladeThickness"
    | "footLength"
    | "footWidth"
    | "footHeight"
    | "wall";

  /** Every dimension of a fin. */
  export type Dimension = BladeDimension | ShapeDimension;

  /** The authored foot pocket and blade thickness of a fin that states none. */
  export const REFERENCE: Readonly<Record<ShapeDimension, number>> =
    SWIM_FIN_REFERENCE;

  /** Source location, optional scene ID and positive fin dimensions. */
  export interface IParams
    extends Record<BladeDimension, number>,
      Partial<Record<ShapeDimension, number>> {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Scene subject ID. Defaults to `swimFin`. */
    id?: string;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SWIM_FIN_UNITS;
}
