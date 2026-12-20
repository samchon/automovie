import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { SPRINGBOARD_BANDS } from "../../internal/training-apparatus/SPRINGBOARD_BANDS";
import { SPRINGBOARD_UNITS } from "../../internal/training-apparatus/SPRINGBOARD_UNITS";
import { createSpringboardArchetype } from "../../internal/training-apparatus/createSpringboardArchetype";

/** Constructs the springboard archetype from its recipe. */
export namespace AutoMovieArchetypeSpringboard {
  /**
   * A vault's springboard: a board the gymnast lands on with both feet out of
   * the run-up hurdle and takes off from toward the vaulting table.
   *
   * The run goes along `+Z`; the board lies centred on the origin along `Z`.
   * `surface` is its top, `+Y` up, drawn level at the board's height (a first
   * pass: the real board rises toward its front edge).
   *
   * @param params Installed mass, regulation dimensions and source.
   * @param seed Selects unspecified dimensions within their tolerances.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSpringboard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSpringboard.Affordance,
    AutoMovieArchetypeSpringboard.Dimension
  > {
    return createSpringboardArchetype(params, seed);
  }

  /** The affordance ids: `surface`, the board's top. */
  export type Affordance = "surface";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: along `Z`, the run's direction.
   * - `width`: along `X`.
   * - `height`: the top above the floor.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "width" | "height" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SPRINGBOARD_UNITS;

  /** The parameters: any figure fixed inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    mass: number;
    /** The model's id, unique in a scene; `springboard` when absent. */
    id?: string;
  }

  /** The band of each figure. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    SPRINGBOARD_BANDS;
}
