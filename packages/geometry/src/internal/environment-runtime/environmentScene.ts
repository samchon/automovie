import type { IAutoMovieEnvironmentCollisionShape } from "@automovie/interface";

import type { IEnvironmentState } from "./IEnvironmentState";
import { prepareEnvironmentScene } from "./prepareEnvironmentScene";

/**
 * List what a body meets in an environment at a second: every solid, and the
 * grounds that are walkable and available by then.
 *
 * @param moved The solids and the grounds of placements that no longer stand as
 *   declared, by placement id.
 */
export function environmentScene(
  { patches, grounds, collisions }: Pick<IEnvironmentState, "patches" | "grounds" | "collisions">, at: number,
  moved: ReadonlyMap<string, readonly IAutoMovieEnvironmentCollisionShape[]>,
): readonly IAutoMovieEnvironmentCollisionShape[] {
  return prepareEnvironmentScene({ patches, grounds, collisions })(at, moved);
}
