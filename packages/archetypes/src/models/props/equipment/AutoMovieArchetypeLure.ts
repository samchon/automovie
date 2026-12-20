import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation } from "@automovie/interface";

import { LURE_UNITS } from "../../../internal/handheld-accessories/LURE_UNITS";
import { createLureArchetype } from "../../../internal/handheld-accessories/createLureArchetype";

/** Constructs the lure archetype from its recipe. */
export namespace AutoMovieArchetypeLure {
  /**
   * A small fishing lure: a body the line ties to at its `eye`, cast from a
   * rod's tip and drawn back through the water.
   *
   * It lies at the origin along `+Z`, the eye at its front end.
   *
   * @param params Measured dimensions in metres and mass in kilograms.
   * @param seed Optional draw identity.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeLure.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLure.Affordance,
    AutoMovieArchetypeLure.Dimension
  > {
    return createLureArchetype(params, seed);
  }

  /**
   * The affordance id `eye`: the ring at the body's front end, half the lure's
   * `length` along `+Z` from its centre, a socket the line ties to. Its `+Y`
   * points out along `+Z` and its `+X` along `X`.
   */
  export type Affordance = "eye";

  /** The dimensions supplied by the author. */
  export type Dimension = "length" | "mass" | "thickness";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = LURE_UNITS;

  /** The dimensions fixed by the author, and an optional scene id. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    /** A unique scene identifier, defaulting to the family name. */
    id?: string;
  }

}
