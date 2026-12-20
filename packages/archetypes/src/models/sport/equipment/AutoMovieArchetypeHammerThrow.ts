import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { HAMMER_THROW_BANDS } from "../../../internal/sport-implements/HAMMER_THROW_BANDS";
import { HAMMER_THROW_UNITS } from "../../../internal/sport-implements/HAMMER_THROW_UNITS";
import { createHammerThrowArchetype } from "../../../internal/sport-implements/createHammerThrowArchetype";

/** Canonical producer and authoring contract for Hammer Throw. */
export namespace AutoMovieArchetypeHammerThrow {
  /**
   * The categories:
   *
   * - `men`: the men's hammer, at most 1215 mm long and 7.26 kg.
   * - `women`: the women's hammer, at most 1195 mm long and 4 kg.
   */
  export type Kind = "men" | "women";

  /**
   * The affordance ids:
   *
   * - `handle`: the handle, a bar along `X` taken from above.
   * - `head`: the head's centre, its `+Y` along the wire away from the handle.
   */
  export type Affordance = "handle" | "head";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the head's bottom to the handle's inside.
   * - `diameter`: the head's.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "diameter" | "mass";

  /**
   * The parameters: the category, and any free dimension fixed to a value
   * inside its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    handleDiameter: number;
    handleWidth: number;
    wireDiameter: number;
    /** Which category. */
    kind: Kind;

    /** The model's id, unique in a scene; `hammerThrow` when absent. */
    id?: string;
  }

  /** Every category, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["men", "women"];

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = HAMMER_THROW_UNITS;

  /** The band of each free dimension, by category. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = HAMMER_THROW_BANDS;

  /**
   * A competition hammer of the hammer throw, the men's or the women's: a metal
   * head on a steel wire with a two-hand handle.
   *
   * It stands on its head with the wire straight up along `+Y`, the handle
   * level along `X` at the top. `handle` is the loop both hands close on;
   * `head` the ball's centre, its `+Y` out along the wire's line away from the
   * handle, the end a swing whirls.
   *
   * @param params The category and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.Draws within each free dimension's band. Omit for midpoints.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeHammerThrow.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHammerThrow.Affordance,
    AutoMovieArchetypeHammerThrow.Dimension
  > {
    return createHammerThrowArchetype(params, seed);
  }
}
