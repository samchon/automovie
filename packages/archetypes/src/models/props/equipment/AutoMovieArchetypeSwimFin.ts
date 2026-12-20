import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SWIM_FIN_UNITS } from "../../../internal/wearable-geometry/SWIM_FIN_UNITS";
import { createSwimFinArchetype } from "../../../internal/wearable-geometry/createSwimFinArchetype";

/** Constructs the swim fin archetype from its recipe. */
export namespace AutoMovieArchetypeSwimFin {
  /**
   * Build one rubber full-foot swimming fin.
   *
   * The local origin is the pocket's heel, `+Y` points up, and `+Z` points
   * towards the toe and blade. Mount the foot using the `wear` socket at the
   * ankle. The `blade` surface exposes its width across the foot and depth
   * along the foot in metres. Fin-swimming motion uses their product as the
   * area of one blade.
   *
   * @param params Optional subject ID and fixed dimensions.
   * @param seed Draws omitted dimensions within their bands. Omit it to use
   *   0.375 m blade length, 0.20 m blade width, and 0.80 kg mass.
   * @returns The admitted model or independent authored input findings.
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
  /** `wear` mounts the pocket at the ankle. `blade` is the upper blade face. */
  export type Affordance = "wear" | "blade";

  /** Blade length and width in metres and the mass of one fin in kilograms. */
  export type Dimension = "length" | "width" | "mass";

  /** Source location, optional scene ID and required positive fin dimensions. */
  export interface IParams extends Record<Dimension, number> {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Scene subject ID. Defaults to `swimFin`. */
    id?: string;
  }

  /** Units used for the blade's two lengths and the mass of one fin. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SWIM_FIN_UNITS;
}
