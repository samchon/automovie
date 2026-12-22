import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { HAIR_TIE_UNITS } from "../../../internal/hair-tie/HAIR_TIE_UNITS";
import { createHairTieArchetype } from "../../../internal/hair-tie/createHairTieArchetype";

/** Declares an elastic hair band and a scrunchie. */
export namespace AutoMovieArchetypeHairTie {
  /**
   * Declare a tie lying flat on Y zero, round the vertical axis.
   *
   * The `stretch` slider draws the left half toward `+X` and the right half,
   * which follows it, toward `-X`.
   *
   * @param params The required kind, source location, optional scene ID and the
   *   authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHairTie.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHairTie.Affordance,
    AutoMovieArchetypeHairTie.Dimension
  > {
    return createHairTieArchetype(params, seed);
  }

  /** A plain round band, or a thicker cloth scrunchie. */
  export type Kind = "elasticBand" | "scrunchie";

  /**
   * Places and controls:
   *
   * - `wristWear`, `hairWear`: the loop's centre, facing up and down.
   * - `stretchGripLeft`, `stretchGripRight`: inner pinches on each half.
   * - `mouthHold`: the front of the left half, held between lips.
   * - `stretch`, `stretchRight`: the halves drawing apart.
   */
  export type Affordance =
    | "wristWear"
    | "hairWear"
    | "stretchGripLeft"
    | "stretchGripRight"
    | "mouthHold"
    | "stretch"
    | "stretchRight";

  /**
   * Outer `diameter`, band `thickness` and each half's `stretch` in metres, and
   * `mass` in kilograms.
   */
  export type Dimension = "diameter" | "thickness" | "stretch" | "mass";

  /** Kind, source location, optional scene ID and the authored dimensions. */
  export interface IParams extends Record<Dimension, number> {
    /** Selects the form of the tie. */
    kind: Kind;

    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `hairTie`. */
    id?: string;
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAIR_TIE_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { elasticBand: {}, scrunchie: {} };

  /**
   * One authored layout for display and for callers without a measured tie. No
   * product was measured for it.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    diameter: 0.05,
    thickness: 0.006,
    stretch: 0.02,
    mass: 0.004,
  };
}
