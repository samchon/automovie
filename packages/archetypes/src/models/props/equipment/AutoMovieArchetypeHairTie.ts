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
   * The `stretch` slider draws the left side toward `+X` and the right side,
   * which follows it, toward `-X`. The strands in front and behind grow with
   * them, so the loop stays closed at every stretch.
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
   * - `stretchGripLeft`, `stretchGripRight`: the band at each side, taken from
   *   inside the loop.
   * - `mouthHold`: the middle of the front strand, held between lips.
   * - `stretch`: the left side drawing out, which the right side follows as
   *   `stretchRight`.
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
   * Outer `diameter` at rest, band `thickness` and how far each side can
   * `stretch`, in metres, and `mass` in kilograms.
   */
  export type AuthoredDimension = "diameter" | "thickness" | "stretch" | "mass";
  /**
   * The authored dimensions and `widest`, the loop's outer width at which its
   * elastic gives no more, in metres.
   */
  export type Dimension = AuthoredDimension | "widest";

  /** Kind, source location, optional scene ID and the authored dimensions. */
  export interface IParams extends Record<AuthoredDimension, number> {
    /** Selects the form of the tie. */
    kind: Kind;
    /** The elastic's limit; two and a half diameters when left out. */
    widest?: number;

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
   * One authored layout of each kind, for display and for callers without a
   * measured tie. No product was measured for it.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<AuthoredDimension, number>>>
  > = {
    elasticBand: {
      diameter: 0.055,
      thickness: 0.004,
      stretch: 0.04,
      mass: 0.002,
    },
    scrunchie: { diameter: 0.1, thickness: 0.026, stretch: 0.04, mass: 0.01 },
  };
}
