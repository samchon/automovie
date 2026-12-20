import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createServingTrayArchetype } from "../../../internal/tableware-geometry/createServingTrayArchetype";
import type { AutoMovieArchetypeTray } from "./AutoMovieArchetypeTray";

/** A low tray that carries glasses and dishes. */
export namespace AutoMovieArchetypeServingTray {
  /**
   * A low serving tray with a real floor and side grips at its short ends, a
   * flat-hand hold under its centre and a glass socket on its floor.
   *
   * @param params Source location, scene id, model choice and authored mass
   *   and wall thickness.
   * @param seed Draws an omitted model choice.
   * @returns The serving tray model declaration.
   */
  export function create(
    params: AutoMovieArchetypeServingTray.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeServingTray.Affordance,
    AutoMovieArchetypeServingTray.Dimension
  > {
    return createServingTrayArchetype(params, seed);
  }

  /**
   * IKEA's serving trays read, each fixing its outside size:
   *
   * - `smorling`: SMÖRLING, 0.36 by 0.2 m and 3 cm tall.
   * - `grilltider`: GRILLTIDER, 0.4 by 0.3 m and 2 cm tall.
   * - `smula`: SMULA, 0.52 by 0.35 m and 3 cm tall.
   */
  export type Model = "smorling" | "grilltider" | "smula";

  /** Outer width, depth, height and wall thickness in metres, mass in kg. */
  export type Dimension = "depth" | "height" | "wall" | "mass" | "width";

  /**
   * The affordance ids: `inside`, `leftHandle`, `rightHandle`, `palm`, `rest`.
   */
  export type Affordance =
    | "inside"
    | "leftHandle"
    | "rightHandle"
    | "palm"
    | "rest";

  /** Source location, optional model ID and authored mass and wall thickness. */
  export type IParams = Pick<
    AutoMovieArchetypeTray.IKindParams<"tray">,
    "location" | "id" | "model" | "mass" | "wall"
  >;
}
