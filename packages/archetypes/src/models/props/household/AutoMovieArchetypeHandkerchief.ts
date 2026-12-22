import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { HANDKERCHIEF_UNITS } from "../../../internal/handkerchief/HANDKERCHIEF_UNITS";
import { createHandkerchiefArchetype } from "../../../internal/handkerchief/createHandkerchiefArchetype";

/** Declares a square handkerchief. */
export namespace AutoMovieArchetypeHandkerchief {
  /**
   * Declare a handkerchief lying centred on the floor at Y zero.
   *
   * A `folded` handkerchief is four layers, each half the side square; a
   * `draped` one is opened flat at its full side, and how it hangs over what
   * holds it is the engine's work.
   *
   * @param params Source location, optional scene ID, the state and the cloth's
   *   dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHandkerchief.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHandkerchief.Affordance,
    AutoMovieArchetypeHandkerchief.Dimension
  > {
    return createHandkerchiefArchetype(params, seed);
  }

  /**
   * Places of the cloth:
   *
   * - `centerDab`: the middle of the upper face, for dabbing.
   * - `grip`: a pinch across the middle of the cloth.
   * - `cornerPinch`: a pinch at the `+X`, `+Z` corner.
   * - `pocketFold`: a folded cloth's underside, to seat it in a pocket.
   */
  export type Affordance =
    | "centerDab"
    | "grip"
    | "cornerPinch"
    | "pocketFold";

  /**
   * Authored measurements:
   *
   * - `sideLength`: the opened square's side, metres.
   * - `thickness`: one layer of cloth, metres.
   * - `arealMass`: mass per square metre of cloth, `kg/m2`.
   */
  export type Dimension = "sideLength" | "thickness" | "arealMass";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HANDKERCHIEF_UNITS;

  /** No dimension has a measured range; every value is authored. */
  export const BANDS: Readonly<Record<never, IAutoMovieModelBand>> = {};

  /**
   * One authored cotton square for display and for callers without a measured
   * one. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    sideLength: 0.34,
    thickness: 0.0004,
    arealMass: 0.11,
  };

  /** Source location, optional scene ID, state and dimensions. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `handkerchief`. */
    id?: string;

    /** Folded in quarters, or opened flat for the engine to drape. */
    state: "folded" | "draped";
  }
}
