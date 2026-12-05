import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeStairsData } from "../internal/building-access/AutoMovieArchetypeStairsData";

import { createStairsArchetype } from "../internal/building-access/createStairsArchetype";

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
   * @param params Riser count, rail sides, occupancy, ID and fixed dimensions.
   *   The default has 12 risers and rails on both sides.
   * @param seed Draws the omitted occupancy and free dimensions. Omit the seed
   *   for `under50` and the midpoint of each free band.
   * @returns The composite flight with body mass equal to `mass` times `steps`.
   * @throws {AutoMovieArchetypeRefusal} If steps is not an integer from 2 to
   *   20, a rail or occupancy is unknown, or a fixed free dimension is
   *   invalid.
   */
  export function create(
    params: AutoMovieArchetypeStairs.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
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
  export const STEPS: number = 20;

  /** Horizontal gap from the flight edge to the outside of its rail, 0.038 m. */
  export const CLEARANCE: number = 0.038;

  /** Level rail extension uphill beyond the final nosing, 0.305 m. */
  export const EXTENSION: number = 0.305;

  /** Maximum landing depth along the flight, 48 in (1.2192 m). */
  export const LANDING: number = 48 * AutoMovieArchetypeUnits.INCH;

  /**
   * Names the staged contacts on the flight.
   *
   * `step1` through `step<steps>` are ledges facing `-Z`, with the last at the
   * first edge of the landing. `landing` covers the level top. `leftRail` and
   * `rightRail`, when present, are sloped bars on `+X` and `-X`.
   */
  export type Affordance =
    | `step${number}`
    | "landing"
    | "leftRail"
    | "rightRail";

  /**
   * Measurements that determine the model's flight and handrails.
   *
   * In metres, `riser` is the step height, `tread` the nosing-to-nosing run,
   * `width` the occupancy-selected flight width, `railHeight` the vertical
   * height above the nosings to the sloped bar's top, and `railDiameter` the
   * bar diameter. `mass` is kilograms per riser.
   */
  export type Dimension =
    | "riser"
    | "tread"
    | "width"
    | "railHeight"
    | "railDiameter"
    | "mass";

  /** Metres for flight and rail lengths, kilograms per riser for `mass`. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    riser: "m",
    tread: "m",
    width: "m",
    railHeight: "m",
    railDiameter: "m",
    mass: "kg",
  };

  /**
   * Width class `under50` for fewer than 50 occupants or `over50` for 50 or
   * more.
   */
  export type Occupancy = "under50" | "over50";

  /**
   * Flight widths in metres by occupancy class.
   *
   * `under50` is 0.914 m and is the seedless default. `over50` is 1.118 m.
   */
  export const OCCUPANCIES: Readonly<
    Record<Occupancy, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    under50: { width: 0.914 },
    over50: { width: 1.118 },
  };

  /**
   * Sets the flight's count, rail sides, occupancy, ID and fixed dimensions.
   *
   * Select `occupancy` to set the width. Give a fixed value from its band for
   * any of the other dimensions you need to control.
   */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "width">, number>
  > {
    /**
     * Width class. The seed chooses an omitted class. The seedless default is
     * `under50`.
     */
    occupancy?: Occupancy;

    /**
     * Integer number of risers, 2 through 20, including the final rise onto the
     * landing. Defaults to 12.
     */
    steps?: number;

    /** Rail sides while facing uphill. Defaults to `both`. */
    rail?: Rail;

    /** Scene-unique model ID. Defaults to `stairs`. */
    id?: string;
  }

  /**
   * Inclusive intervals for dimensions that callers may fix or let the seed
   * draw.
   *
   * Riser 0.102?0.178 m, tread 0.279?0.3302 m, rail height 0.865?0.965 m, rail
   * diameter 0.032?0.051 m and mass 30?60 kg per riser.
   */
  export const BANDS: Readonly<
    Record<Exclude<Dimension, "width">, IAutoMovieArchetypeBand>
  > = {
    riser: AutoMovieArchetypeBand.metres(
      0.102,
      0.178,
      `${AutoMovieArchetypeStairsData.IBC} 1011.5.2, risers 4 to 7 in (102 to 178 mm); ${AutoMovieArchetypeStairsData.ADA} 504.2 agrees`,
    ),
    tread: AutoMovieArchetypeBand.metres(
      0.279,
      13 * AutoMovieArchetypeUnits.INCH,
      `${AutoMovieArchetypeStairsData.IBC} 1011.5.2, treads at least 11 in (279 mm); the upper end, 13 in, is an estimate`,
      true,
    ),
    railHeight: AutoMovieArchetypeBand.metres(
      0.865,
      0.965,
      `${AutoMovieArchetypeStairsData.ADA} 505.4, gripping surface 34 to 38 in (865 to 965 mm) above the nosings; ${AutoMovieArchetypeStairsData.IBC} 1014.2 agrees`,
    ),
    railDiameter: AutoMovieArchetypeBand.metres(
      0.032,
      0.051,
      `${AutoMovieArchetypeStairsData.ADA} 505.7.1, circular gripping surface 1-1/4 to 2 in (32 to 51 mm)`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      30,
      60,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };
}
