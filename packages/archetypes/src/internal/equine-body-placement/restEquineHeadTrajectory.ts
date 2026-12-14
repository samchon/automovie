import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";

/**
 * The rest carriage: no turn.
 * @returns The identity turns.
 */
export function restEquineHeadTrajectory(): IEquineHeadReachTurn {
  const identity: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  return { neck: identity, head: identity };
}
