import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareStairsPartParams } from "../../../internal/architecture-parts/IDeclareStairsPartParams";
import { declareStairsPart } from "../../../internal/architecture-parts/declareStairsPart";

import { STAIRS_BANDS } from "../../../internal/building-access/STAIRS_BANDS";
import { STAIRS_BUILD } from "../../../internal/building-access/STAIRS_BUILD";
import { STAIRS_COLORS } from "../../../internal/building-access/STAIRS_COLORS";
import { STAIRS_LANDING } from "../../../internal/building-access/STAIRS_LANDING";
import { STAIRS_OCCUPANCIES } from "../../../internal/building-access/STAIRS_OCCUPANCIES";
import { STAIRS_UNITS } from "../../../internal/building-access/STAIRS_UNITS";
import { createStairsArchetype } from "../../../internal/building-access/createStairsArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Creates straight flights with numbered nosings and optional handrail
 * contacts.
 */
export namespace AutoMovieArchetypeStairs {
  /**
   * Creates a straight flight rising along `+Z`, with a level landing at its
   * top.
   *
   * Use `step1` onward as the nosing contacts. The first sits at `z = 0`. Each
   * subsequent one rises by `riser` and advances by `tread`. The final nosing
   * begins the landing. Each selected handrail exposes its sloped gripping
   * run.
   *
   * @param params Riser count, tread, mass, rail sides, occupancy, ID and fixed
   *   dimensions. Rails stand on both sides when none is named.
   * @param seed Compiler seed for free measurements and options. Supply all
   *   free inputs when no enclosing seed is available.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeStairs.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStairs.Affordance,
    AutoMovieArchetypeStairs.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createStairsArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.stairs,
    );
  }

  /** Handrail selection seen while facing uphill along `+Z`. */
  export type Rail = "left" | "right" | "both" | "none";

  /** Accepted `rail` values in the order `left`, `right`, `both`, `none`. */
  export const RAILS: readonly Rail[] = ["left", "right", "both", "none"];

  /** Horizontal gap from the flight edge to the outside of its rail, 0.038 m. */
  export const CLEARANCE: number = STAIRS_BUILD.clearance;

  /** Level rail extension uphill beyond the final nosing, 0.305 m. */
  export const EXTENSION: number = STAIRS_BUILD.extension;

  /** What a flight leaves its rails, metres. */
  export interface IBuild {
    /** From the flight's edge to the outside of its rail. */
    clearance: number;

    /** The rail's level run past the last nosing. */
    extension: number;
  }

  /** The build a flight takes where the author states none. */
  export const BUILD: Readonly<IBuild> = STAIRS_BUILD;

  /**
   * What of a flight of stairs has a color of its own:
   *
   * - `steps`: the steps and landings.
   * - `rail`: the rails and posts.
   */
  export type Colored = "steps" | "rail";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = STAIRS_COLORS;

  /**
   * The deepest landing a flight has where the author states no depth, 48 in
   * (1.2192 m); a narrower flight's is as deep as it is wide.
   */
  export const LANDING: number = STAIRS_LANDING;

  /**
   * Names the staged contacts on the flight.
   *
   * `step1` through `step<steps>` are ledges facing `-Z`, with the last at the
   * first edge of the landing. `landing` covers the level top. `leftRail` and
   * `rightRail`, when present, are sloped bars on `+X` and `-X`.
   * `leftHandrail` and `rightHandrail` are the same bars as the line a hand
   * glides along, from one tread before the first nosing to the landing.
   */
  export type Affordance =
    | `step${number}`
    | "landing"
    | "leftRail"
    | "rightRail"
    | "leftHandrail"
    | "rightHandrail";

  /**
   * Measurements that determine the model's flight and handrails.
   *
   * In metres, `riser` is the step height, `tread` the nosing-to-nosing run,
   * `slant` the compiler-resolved hypotenuse of `riser` and `tread`, `width`
   * the flight width, stated or selected by occupancy, `railHeight` the
   * vertical height above the nosings to the sloped bar's top, `railDiameter`
   * the bar diameter, and `landing` the depth of the level top along the flight.
   * `steps` counts the risers and `mass` is kilograms per riser.
   */
  export type Dimension = "slant"
    | "steps"
    | "riser"
    | "tread"
    | "width"
    | "railHeight"
    | "railDiameter"
    | "landing"
    | "mass";

  /** Metres for flight and rail lengths, kilograms per riser for `mass`. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = STAIRS_UNITS;

  /**
   * Width class `under50` for fewer than 50 occupants or `over50` for 50 or
   * more.
   */
  export type Occupancy = keyof typeof STAIRS_OCCUPANCIES;

  /**
   * Flight widths in metres by occupancy class.
   *
   * `under50` is 0.914 m. `over50` is 1.118 m.
   */
  export const OCCUPANCIES: Readonly<
    Record<Occupancy, IAutoMovieModelOption<Dimension>>
  > = STAIRS_OCCUPANCIES;

  /**
   * Sets the flight's count, rail sides, occupancy, ID and fixed dimensions.
   *
   * Select `occupancy` to take the width of its class, or state a `width` of your
   * own, and state any other dimension you need to control. The building code asks
   * for treads of 11 in, 0.279 m (IBC 1011.5.2), and gives the ranges a seed draws
   * from. An author may state sizes outside them.
   */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions, Partial<
    Record<Exclude<Dimension, "slant">, number>
  > {
    readonly location?: IAutoMovieCompilerLocation;
    tread: number;
    mass: number;

    /**
     * Width class. The seed chooses an omitted class where no `width` is stated.
     */
    occupancy?: Occupancy;

    /**
     * Number of risers, two at least, including the final rise onto the landing.
     *
     * @minimum 2
     * @multipleOf 1
     */
    steps: number;

    /** Rail sides while facing uphill. */
    rail: Rail;

    /** Scene-unique model ID. Defaults to `stairs`. */
    id?: string;

    /** What the flight leaves its rails, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Inclusive intervals for dimensions that callers may fix or let the seed
   * draw.
   *
   * Supply the riser count, the tread depth and the mass per riser. The
   * compiler measures the slant.
   */
  export const BANDS: Readonly<
    Record<"riser" |"railHeight" | "railDiameter", IAutoMovieModelBand>
  > = STAIRS_BANDS;

  /** Reference step count, tread, mass and rail configuration in metres and kilograms. */
  export const REFERENCE = {
    steps: 7,
    tread: 0.3,
    mass: 40,
    rail: "both",
  } as const;

  /** Parameters for declaring a straight stair flight as a reusable part. */
  export type IPartParams = IDeclareStairsPartParams;

  /**
   * Declare a straight stair flight rising along `+Z` with numbered nosings,
   * top landing and optional handrails. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for moulded nosings and flanged handrail posts.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareStairsPart(params);
  }
}
