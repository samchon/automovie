import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import type { IEnvironmentTaken } from "../IEnvironmentTaken";
import type { IFurnishWall } from "./IFurnishWall";

/** The floor of a room before anything stands on it. */
export interface IFurnishFloor {
  /** The free floor's outer ring, then its holes. */
  readonly rings: readonly (readonly IAutoMoviePlanarPoint[])[];

  /** Its walls by edge. */
  readonly walls: ReadonlyMap<string, IFurnishWall>;

  /** The flights on it. */
  readonly taken: readonly IEnvironmentTaken[];

  /** Convex pieces of the areas that stay free, named after their areas. */
  readonly kept: readonly IEnvironmentTaken[];
}
