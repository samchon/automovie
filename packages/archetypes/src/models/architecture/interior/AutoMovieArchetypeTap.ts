import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { TAP_BANDS } from "../../../internal/plumbing-fixtures/TAP_BANDS";
import { TAP_UNITS } from "../../../internal/plumbing-fixtures/TAP_UNITS";
import { createTapArchetype } from "../../../internal/plumbing-fixtures/createTapArchetype";

/** Constructs the tap archetype from its recipe. */
export namespace AutoMovieArchetypeTap {
  /**
   * A single-lever mixer tap of a sink or a basin.
   *
   * It stands on the counter at the origin, its body rising along `+Y` and its
   * spout reaching out along `+Z` over the basin, toward whoever uses it.
   * `lever` is the lever's hub on the body's top, a knob turned about its
   * upright axis, `+Y` up toward the hand that comes from above; `spout` the
   * spout's mouth, facing down, where the water comes out and a hand or a glass
   * is held under.
   *
   * @param params Any dimension the author fixes.
   * @param seed Draws within each free dimension's band.
   * @returns The fixture declaration.
   */
  export function create(
    params: AutoMovieArchetypeTap.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTap.Affordance,
    AutoMovieArchetypeTap.Dimension
  > {
    return createTapArchetype(params, seed);
  }


  /**
   * The affordance ids:
   *
   * - `lever`: the lever's hub, a knob turned about `+Y`.
   * - `spout`: the spout's mouth, facing down.
   */
  export type Affordance = "lever" | "spout";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the body's top above the counter.
   * - `diameter`: the body's.
   * - `reach`: the spout's mouth out from the body's axis.
   * - `outlet`: the spout's mouth above the counter.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "diameter" | "reach" | "outlet" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TAP_UNITS;

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `tap` when absent. */
    id?: string;
    location: IAutoMovieCompilerLocation;
    mass: number;
    diameter: number;
    spoutDiameter: number;
    /** Cold-to-hot rotation in degrees. */
    turn: number;
    lever: { width: number; height: number; depth: number };
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Record<"height" | "outlet" | "reach", IAutoMovieModelBand>> =
    TAP_BANDS;
}
