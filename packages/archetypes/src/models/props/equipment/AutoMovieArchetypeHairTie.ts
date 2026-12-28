import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { HAIR_TIE_REFERENCE } from "../../../internal/hair-tie/HAIR_TIE_REFERENCE";
import { HAIR_TIE_UNITS } from "../../../internal/hair-tie/HAIR_TIE_UNITS";
import { createHairTieArchetype } from "../../../internal/hair-tie/createHairTieArchetype";
import { declareHairTiePart } from "../../../internal/hair-tie/declareHairTiePart";

/** Declares an elastic hair band and a scrunchie. */
export namespace AutoMovieArchetypeHairTie {
  /**
   * Declare a tie lying flat on Y zero, round the vertical axis.
   *
   * The `stretch` slider draws the left side toward `+X` and the right side,
   * which follows it, toward `-X`. The strands in front and behind grow with
   * them, so the loop stays closed at every stretch.
   *
   * @param params The required kind, source location, optional scene ID and any
   *   dimension other than the kind's own.
   * @param seed Decides nothing here, since no size is drawn.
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
   * - `leftStretchGrip`, `rightStretchGrip`: the band at each side, taken from
   *   inside the loop.
   * - `mouthGrip`: the middle of the front strand, held between lips.
   * - `stretch`: the left side drawing out, which the right side follows as
   *   `stretchRight`.
   */
  export type Affordance =
    | "wristWear"
    | "hairWear"
    | "leftStretchGrip"
    | "rightStretchGrip"
    | "mouthGrip"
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

  /**
   * Kind, source location, optional scene ID and the authored dimensions; one
   * left out is the kind's in {@link REFERENCE}.
   */
  export interface IParams extends Partial<Record<AuthoredDimension, number>> {
    /** Which tie: it gives every size, the name and the color left out. */
    kind: Kind;

    /** What it is called, such as a rubber band; the kind's name when absent. */
    name?: string;

    /** Color of the band, as `#rrggbb`; the kind's when absent. */
    color?: string;

    /** The elastic's limit; two and a half diameters when left out. */
    widest?: number;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `hairTie`. */
    id?: string;
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAIR_TIE_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { elasticBand: {}, scrunchie: {} };

  /**
   * What each kind measures where its author says nothing. The sizes are
   * estimates that an author can state over.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<AuthoredDimension, number>>>
  > = HAIR_TIE_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      elasticBand: true,
      scrunchie: true,
    }),
  } as const;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a hair tie is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<AuthoredDimension, "mass">, PartMeasure>>> {
    /** Which tie; `elasticBand` when absent. */
    readonly kind?: Kind;

    /** Color of the band, as `#rrggbb`. */
    readonly color?: string;

    /** Mass of the hair tie, kilograms. */
    readonly kg?: number;
  }

  /** Declare an elastic hair band or scrunchie lying flat on `y = 0` with `stretch` sliders. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHairTiePart(params, REFERENCE);
  }
}
