import { AutoMovieGeometryTolerance } from "../../math/algebra/AutoMovieGeometryTolerance";
import { DEG2RAD } from "../rotation/quaternion";

/**
 * The farthest that a turn may miss, radians.
 *
 * It keeps the limit of a rotation, and what an arm carries stays within the position limit of its
 * reach.
 */
export const TURN_LIMIT: number = Math.min(
  AutoMovieGeometryTolerance.POLICY.maxRotationDegrees * DEG2RAD,
  AutoMovieGeometryTolerance.POLICY.maxRelativePosition,
);
