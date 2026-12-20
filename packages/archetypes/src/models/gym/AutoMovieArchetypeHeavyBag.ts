import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

import { HEAVY_BAG_UNITS } from "../../internal/training-apparatus/HEAVY_BAG_UNITS";
import { createHeavyBagArchetype } from "../../internal/training-apparatus/createHeavyBagArchetype";

/** Constructs the heavy bag archetype from its recipe. */
export namespace AutoMovieArchetypeHeavyBag {
  /**
   * A hanging heavy bag: a cylinder of the drawn height and diameter hanging
   * from its hook.
   *
   * It hangs from its `hook` at the origin, the middle of its top, the bag
   * below it along `-Y`; the chain is the placement's, since no listing read
   * gives its length; the side struck faces `+Z`. `target` is the bag's face at
   * its middle height, a surface along `+Z` a punch or a kick lands on, `+X`
   * across the bag and its depth the bag's height; `hook` is the hanging point,
   * `+Y` up. Where the hook hangs, a ceiling's or a stand's, is the
   * placement's.
   *
   * A bag swinging after a hit is a force law's work, not this archetype's.
   *
   * @param params Measurements and source for one apparatus.
   * @param seed Selects any unspecified catalogue or regulation dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHeavyBag.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHeavyBag.Affordance,
    AutoMovieArchetypeHeavyBag.Dimension
  > {
    return createHeavyBagArchetype(params, seed);
  }

  /**
   * The affordance ids:
   *
   * - `target`: the struck face at mid-height, `+Y` along `+Z`.
   * - `hook`: the hanging point at the origin.
   */
  export type Affordance = "target" | "hook";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the bag's.
   * - `diameter`: the bag's.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "diameter" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = HEAVY_BAG_UNITS;

  /** Measurements of the installed apparatus. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `heavyBag` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS = {} as const;
}
