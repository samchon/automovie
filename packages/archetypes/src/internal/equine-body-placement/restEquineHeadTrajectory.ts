import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";

/**
 * The rest carriage: no turn.
 * @returns The identity turns.
 */
export function restEquineHeadTrajectory(): IEquineHeadReachTurn {
  const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  return { neck: identity, head: identity };
}
