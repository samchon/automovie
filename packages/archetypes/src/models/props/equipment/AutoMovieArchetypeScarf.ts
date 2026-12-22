import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SCARF_UNITS } from "../../../internal/scarf/SCARF_UNITS";
import { createScarfArchetype } from "../../../internal/scarf/createScarfArchetype";

/** Declares a long woven scarf with fringed ends. */
export namespace AutoMovieArchetypeScarf {
  /**
   * Declare a scarf lying flat on Y zero along X.
   *
   * How it drapes round a neck is the engine's work; the model states the
   * cloth, its size and weight, and the places hands take.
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
   * - `wear`: the middle, laid on a nape.
   * - `neckFront`: the front loop, a quarter toward `+X`.
   * - `knot`: the knot place, a quarter toward `-X`.
   * - `leftTail`, `rightTail`: the ends toward `+X` and `-X`.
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
