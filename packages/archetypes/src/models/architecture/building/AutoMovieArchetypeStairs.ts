import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration,
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { STAIRS_BANDS } from "../../../internal/building-access/STAIRS_BANDS";
import { STAIRS_BUILD } from "../../../internal/building-access/STAIRS_BUILD";
import { STAIRS_CLEARANCE } from "../../../internal/building-access/STAIRS_CLEARANCE";
import { STAIRS_EXTENSION } from "../../../internal/building-access/STAIRS_EXTENSION";
import { STAIRS_LANDING } from "../../../internal/building-access/STAIRS_LANDING";
import { STAIRS_OCCUPANCIES } from "../../../internal/building-access/STAIRS_OCCUPANCIES";
import { STAIRS_STEPS } from "../../../internal/building-access/STAIRS_STEPS";
import { STAIRS_UNITS } from "../../../internal/building-access/STAIRS_UNITS";
import { createStairsArchetype } from "../../../internal/building-access/createStairsArchetype";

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
    return createStairsArchetype(params, seed);
  }

  /** Handrail selection seen while facing uphill along `+Z`. */
  export type Rail = "left" | "right" | "both" | "none";

  /** Accepted `rail` values in the order `left`, `right`, `both`, `none`. */
  export const RAILS: readonly Rail[] = ["left", "right", "both", "none"];

  /** Maximum riser count per flight, 20. The minimum is 2. */
  export const STEPS: number = STAIRS_STEPS;

  /** Horizontal gap from the flight edge to the outside of its rail, 0.038 m. */
  export const CLEARANCE: number = STAIRS_CLEARANCE;

  /** Level rail extension uphill beyond the final nosing, 0.305 m. */
  export const EXTENSION: number = STAIRS_EXTENSION;

  /** What a flight leaves its rails, metres. */
  export interface IBuild {
    /** From the flight's edge to the outside of its rail. */
    clearance: number;

    /** The rail's level run past the last nosing. */
    extension: number;

    /** Colour of the steps and landings, as `#rrggbb`. */
    color: string;

    /** Colour of their rails and posts, as `#rrggbb`. */
    railColor: string;
  }

  /** The build a flight takes where the author states none. */
  export const BUILD: Readonly<IBuild> = STAIRS_BUILD;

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
   * the occupancy-selected flight width, `railHeight` the vertical height above
   * the nosings to the sloped bar's top, `railDiameter` the bar diameter, and
   * `landing` the depth of the level top along the flight.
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
  export type Occupancy = "under50" | "over50";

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
   * Select `occupancy` to set the width, and state any other dimension you need
   * to control. The building code asks for treads of 11 in, 0.279 m (IBC
   * 1011.5.2), and gives the ranges a seed draws from. An author may state sizes
   * outside them.
   */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "width" | "slant">, number>
  > {
    readonly location: IAutoMovieCompilerLocation;
    tread: number;
    mass: number;

    /**
     * Width class. The seed chooses an omitted class.
     */
    occupancy?: Occupancy;

    /**
     * Integer number of risers, 2 through 20, including the final rise onto the
     * landing.
     *
     * @minimum 2
     * @maximum 20
     * @multipleOf 1
     */
    steps: number;

    /** Rail sides while facing uphill. */
    rail: Rail;

    /** Scene-unique model ID. Defaults to `stairs`. */
    id?: string;

    /** What the flight leaves its rails, over {@link BUILD}. */
    build?: Partial<IBuild>;
  }

  /**
   * Inclusive intervals for dimensions that callers may fix or let the seed
   * draw.
   *
   * Supply the tread depth and mass per riser. The compiler measures the slant.
   */
  export const BANDS: Readonly<
    Record<"steps" | "riser" | "railHeight" | "railDiameter", IAutoMovieModelBand>
  > = STAIRS_BANDS;
}
