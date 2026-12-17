import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";

/**
 * A body's turn since the substep's start as a rotation vector, `2 vec(q
 * q_prev^-1)` on the shorter arc, the rotation its derived angular velocity
 * carries (`AutoMovieCoreXpbdIntegration.derive`), radians.
 */
export function turnSolveXpbdContactPositions(
  body: AutoMovieCoreXpbdBody,
): IAutoMovieVector3 {
  const dq: IAutoMovieQuaternion = multiplyQuaternion(
    body.orientation,
    inverseQuaternion(body.previousOrientation),
  );
  const sign: number = dq.w < 0 ? -2 : 2;
  return { x: sign * dq.x, y: sign * dq.y, z: sign * dq.z };
}
