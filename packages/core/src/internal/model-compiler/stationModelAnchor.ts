import type {
  IAutoMovieModelAnchor,
  IAutoMovieRigidTransform,
  IAutoMovieSweepFrame,
  IAutoMovieSweepSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionFromBasis } from "../rotation/rotationOperations/quaternionFromBasis";
import { normalizeSurfaceFrame } from "../surface-placement/normalizeSurfaceFrame";

/**
 * The frame at a station of a swept surface: `+X` along the spine and `+Y` out
 * of the section, or along its first axis on the spine itself.
 *
 * @throws {Error} If an angle is asked of sections joined by parameter, whose
 *   points have no angle.
 */
export function stationModelAnchor(
  surface: IAutoMovieSweepSurface,
  station: IAutoMovieModelAnchor.IStation,
): IAutoMovieRigidTransform {
  const { at, angle } = station;
  if (!(at >= 0 && at <= 1))
    throw new Error(`a station of ${at} lies off the spine, 0 to 1`);
  const section: IAutoMovieSweepFrame = surface.frame(at);
  if (angle === undefined)
    return {
      position: section.origin,
      rotation: quaternionFromBasis(section.normal, section.x, section.y),
    };
  if (surface.sweep.correspondence === "parameter")
    throw new Error(
      "a station's angle needs sections joined by direction, not by parameter",
    );
  const v: number = angle / 360;
  const normal: IAutoMovieVector3 = surface.normal(at, v);
  // The spine's direction stays exact; the normal is made square to it.
  const square: IAutoMovieSweepFrame = normalizeSurfaceFrame({
    origin: surface.point(at, v),
    normal: section.normal,
    forward: normal,
  });
  return {
    position: square.origin,
    rotation: quaternionFromBasis(square.normal, square.x, square.y),
  };
}
