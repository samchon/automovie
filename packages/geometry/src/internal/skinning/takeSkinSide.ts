import type { IAutoMovieQuaternion } from "@automovie/interface";

import { dot } from "../rotation/quaternion";

/**
 * Give a joint's rotation the sign nearest that of the joint it hangs on.
 *
 * @param turn The joint's rotation from rest to pose.
 * @param above The rotation of the joint above, or undefined at a root.
 */
export function takeSkinSide(
  turn: IAutoMovieQuaternion,
  above: IAutoMovieQuaternion | undefined,
): IAutoMovieQuaternion {
  return above !== undefined && dot(turn, above) < 0
    ? { x: -turn.x, y: -turn.y, z: -turn.z, w: -turn.w }
    : turn;
}
