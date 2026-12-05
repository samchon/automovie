import type { IAutoMovieQuaternion } from "@automovie/interface";
import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";

/**
 * The rest carriage: no turn.
 * Returns: The identity turns.
 */
export function restEquineHeadTrajectory(): IEquineHeadReachTurn {
  return { neck: IDENTITY, head: IDENTITY };
}

/**
 * The unit quaternion.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
