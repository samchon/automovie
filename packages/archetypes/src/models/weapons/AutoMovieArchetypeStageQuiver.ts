import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createStageQuiverArchetype } from "../../internal/stage-prop-geometry/createStageQuiverArchetype";
import type { AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";

/** Declares a quiver that is worn, with a place for each arrow. */
export namespace AutoMovieArchetypeStageQuiver {
  /**
   * Worn quiver silhouette.
   *
   * The upright tube exposes a common top socket, separate display slots spread
   * over the mouth, a belt hook and a strap hook.
   *
   * @param params Source location, scene id and authored length, diameter,
   *   slot count and mass.
   * @param seed Reserved for compiler draw consistency.
   * @returns The quiver model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageQuiver.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageQuiver.Affordance,
    AutoMovieArchetypeStageQuiver.Dimension
  > {
    return createStageQuiverArchetype(params, seed);
  }

  /**
   * The shared carrier draw dimensions, in metres unless kilograms or degrees.
   */
  export type Dimension = AutoMovieArchetypeHolster.Dimension;

  /**
   * The carriers' shared affordance ids, documented on
   * `AutoMovieArchetypeHolster.Affordance`. This producer builds `belt`,
   * `strap`, `socket` and the slots `slot1` to `slot<slots>`.
   */
  export type Affordance = AutoMovieArchetypeHolster.Affordance;

  /** Source location, model identity and authored quiver dimensions. */
  export type IParams = Pick<
    AutoMovieArchetypeHolster.IQuiverParams,
    | "location"
    | "id"
    | "color"
    | "length"
    | "diameter"
    | "wall"
    | "slots"
    | "mass"
  >;
}
