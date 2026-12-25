import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";

/**
 * Project a half-turn symmetry axis from a parent frame into an optional offset child frame,
 * returning `null` when the child frame's origin lies off the axis line.
 *
 * Collinearity requires `|about × position| <= COLLINEAR_TOLERANCE * |position|`. When
 * collinear (or when `frame` is absent), the axis is rotated into the child frame by the
 * inverse of `frame.rotation`.
 */
export function projectHalfTurnAxis(
  about: IAutoMovieVector3,
  frame: IAutoMovieRigidTransform | undefined,
): IAutoMovieVector3 | null {
  if (frame === undefined) return about;
  const { position, rotation } = frame;
  const beside: number = AutoMovieGeometryVector3.length(
    AutoMovieGeometryVector3.cross(about, position),
  );
  if (beside > COLLINEAR_TOLERANCE * AutoMovieGeometryVector3.length(position))
    return null;
  return AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(rotation),
    about,
  );
}

/** Relative cross-product tolerance for testing whether a frame origin lies on the turn axis. */
const COLLINEAR_TOLERANCE: number = 1e-9;
