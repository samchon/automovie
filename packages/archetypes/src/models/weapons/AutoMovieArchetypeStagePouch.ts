import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createStagePouchArchetype } from "../../internal/stage-mechanisms/createStagePouchArchetype";
import type { AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";

/** Declares a cartridge box that is worn, with its lid. */
export namespace AutoMovieArchetypeStagePouch {
  /**
   * Worn stage pouch.
   *
   * An 1841 Ordnance Manual infantry cartridge box with a separately articulated
   * lid, belt or strap hooks and individually addressed cartridge sites.
   *
   * @param params Source location, scene id, slot count (1 to 20) and authored flap thickness, flap opening angle and mass.
   * @param seed Reserved for compiler draw consistency.
   * @returns The cartridge box model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStagePouch.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStagePouch.Affordance,
    AutoMovieArchetypeStagePouch.Dimension
  > {
    return createStagePouchArchetype(params, seed);
  }

  /**
   * The shared carrier draw dimensions, in metres unless kilograms or degrees.
   */
  export type Dimension = AutoMovieArchetypeHolster.Dimension;

  /**
   * The carriers' shared affordance ids, documented on
   * `AutoMovieArchetypeHolster.Affordance`. This producer builds `belt`,
   * `strap`, `lid` and the slots `slot1` to `slot<slots>`.
   */
  export type Affordance = AutoMovieArchetypeHolster.Affordance;

  /**
   * Source location, model id, cartridge count (1 to 20), flap
   * dimensions and authored mass.
   */
  export type IParams = Pick<
    AutoMovieArchetypeHolster.IPouchParams,
    | "location"
    | "id"
    | "color"
    | "tinColor"
    | "slots"
    | "length"
    | "thickness"
    | "depth"
    | "width"
    | "wall"
    | "flapThickness"
    | "flapOpen"
    | "mass"
    | "sizes"
    | "build"
  >;
}
