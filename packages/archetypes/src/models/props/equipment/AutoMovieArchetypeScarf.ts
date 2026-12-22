import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SCARF_UNITS } from "../../../internal/scarf/SCARF_UNITS";
import { createScarfArchetype } from "../../../internal/scarf/createScarfArchetype";

/** Declares a long woven scarf. */
export namespace AutoMovieArchetypeScarf {
  /**
   * Declare a scarf lying flat on Y zero, its width along `X` and its length
   * along `Z`, its left end toward `+Z`.
   *
   * The declaration holds the flat cloth. The textile law of a performance lays
   * it round a neck: it reads the part `panel` and the dimensions `width`,
   * `length`, `thickness` and `arealMass`, and the performance states what
   * holds the ends.
   *
   * @param params Source location, optional scene ID and the authored
   *   dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeScarf.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeScarf.Affordance,
    AutoMovieArchetypeScarf.Dimension
  > {
    return createScarfArchetype(params, seed);
  }

  /**
   * Places:
   *
   * - `wear`: the underside of the middle, laid on a nape.
   * - `neckFront`: the edge halfway to the left end, which lies in front of the
   *   neck once the scarf is on.
   * - `knot`: the edge halfway to the right end, where the ends are tied.
   * - `leftTail`, `rightTail`: the ends toward `+Z` and `-Z`.
   */
  export type Affordance =
    | "wear"
    | "neckFront"
    | "leftTail"
    | "rightTail"
    | "knot";

  /**
   * `length`, `width` and `thickness` in metres and `arealMass` in kilograms a
   * square metre.
   */
  export type Dimension = "length" | "width" | "thickness" | "arealMass";

  /** Source location, optional scene ID and the authored dimensions. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `scarf`. */
    id?: string;
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SCARF_UNITS;

  /** No range is measured; every value is authored. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /**
   * One authored layout for display and for callers without a measured scarf.
   * No product was measured for it.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 1.6,
    width: 0.28,
    thickness: 0.004,
    arealMass: 0.25,
  };
}
