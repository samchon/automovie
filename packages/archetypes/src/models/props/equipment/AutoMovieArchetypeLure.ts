import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { LURE_UNITS } from "../../../internal/handheld-accessories/LURE_UNITS";
import { createLureArchetype } from "../../../internal/handheld-accessories/createLureArchetype";

/** Declares a fishing plug with a diving lip and two treble hooks. */
export namespace AutoMovieArchetypeLure {
  /**
   * A small fishing plug: a tapered body the line ties to at its `eye`, with a
   * diving lip under its nose and two treble hooks swinging below it, cast from
   * a rod's tip and drawn back through the water.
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
   * points out along `+Z` and its `+X` along `X`. `frontHook` and `rearHook` are
   * the hinges the two treble hooks swing fore and aft on.
   */
  export type Affordance = "eye" | "frontHook" | "rearHook";

  /**
   * The dimensions supplied by the author: the body's length and thickness and
   * the whole lure's mass; how far the `lip` reaches down, how long a `hook` is
   * and the `wire` it is bent from.
   */
  export type Dimension =
    | "hook"
    | "length"
    | "lip"
    | "mass"
    | "thickness"
    | "wire";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = LURE_UNITS;

  /**
   * The dimensions fixed by the author, and an optional scene id. Lip, hook and
   * wire left out are authored shares of the body.
   */
  export interface IParams
    extends
      Record<"length" | "mass" | "thickness", number>,
      Partial<Record<"hook" | "lip" | "wire", number>> {
    location?: IAutoMovieCompilerLocation;
    /** A unique scene identifier, defaulting to the family name. */
    id?: string;
  }

}
