import type { IAutoMovieQuaternion } from "@automovie/interface";
import * as EquineHeadReach from "../EquineHeadReach";

/**
 * The rest carriage: no turn.
 * Returns: The identity turns.
 */
export function rest(): EquineHeadReach.ITurn {
  return { neck: IDENTITY, head: IDENTITY };
}

/*
 * The unit quaternion.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
