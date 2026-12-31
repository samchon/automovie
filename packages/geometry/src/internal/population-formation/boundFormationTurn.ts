import type {
  IAutoMovieFormationMotionState,
  IAutoMovieFormationSlotState,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";

type ITurned =
  | Pick<IAutoMovieFormationMotionState, "facingOffsetDeg" | "tilt">
  | Pick<IAutoMovieFormationSlotState, "facingOffsetDeg" | "tilt">;

/**
 * Bound the radians that a blend between two states turns for each unit of its
 * ratio, the heading and the tilt added. A jump turns no more than that either.
 */
export function boundFormationTurn(from: ITurned, to: ITurned): number {
  const heading: number =
    AutoMovieGeometryMath.radians(Math.abs(to.facingOffsetDeg - from.facingOffsetDeg));
  if (from.tilt === undefined && to.tilt === undefined) return heading;
  return heading + TILT_SPEED * AutoMovieGeometryQuaternion.angle(
    from.tilt ?? AutoMovieGeometryQuaternion.identity(),
    to.tilt ?? AutoMovieGeometryQuaternion.identity(),
  );
}

/**
 * `prepareSlerp` blends ends with a dot product above 0.9995 by a normalized chord.
 * Its fastest turn, at the middle, is `2 tan(a / 2) / a` times the mean one, where
 * `cos(a)` is that product: at most 1.0000834.
 */
const TILT_SPEED: number = 1.0001;
