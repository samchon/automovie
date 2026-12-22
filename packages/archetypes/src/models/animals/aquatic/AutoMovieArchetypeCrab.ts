import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { CRAB_REFERENCE } from "../../../internal/crab-geometry/CRAB_REFERENCE";
import { CRAB_UNITS } from "../../../internal/crab-geometry/CRAB_UNITS";
import { createCrabArchetype } from "../../../internal/crab-geometry/createCrabArchetype";

/** Declares a shore crab standing on its eight walking legs. */
export namespace AutoMovieArchetypeCrab {
  /**
   * Declare a crab at rest: a broad shell on four pairs of walking legs, with
   * two raised claws and two eyes.
   *
   * The origin lies on the floor under the shell and the eyes look toward
   * `+Z`. The crab walks sideways along `X`. Every other size is an authored
   * share of the shell's width. The claws do not move.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeCrab.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCrab.Affordance,
    AutoMovieArchetypeCrab.Dimension
  > {
    return createCrabArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `<side>Leg<n>Joint1`: a walking leg's ball joint at the shell,
   *   `leftLeg1` in front to `leftLeg4` behind; `+X` is left.
   * - `<side>Leg<n>Joint2`: the same leg's knee.
   * - The feet are the entity's effectors `leftLeg1` to `rightLeg4`.
   */
  export type Affordance = `${string}Joint${number}`;

  /**
   * The measurements, metres except where stated:
   *
   * - `width`: the shell from side to side.
   * - `mass`: the whole crab, kilograms.
   */
  export type Dimension =
    | "width"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `crab`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CRAB_UNITS;

  /** One authored layout to pass to {@link create}; it was not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    CRAB_REFERENCE;
}
