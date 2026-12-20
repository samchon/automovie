import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

/**
 * A frame from an origin, an axis and a hint of the up direction.
 *
 * @param origin The centre on the wall, mm.
 * @param axis The outward direction, any length.
 * @param up A direction the frame's up is the closest perpendicular of to the axis.
 * @returns The frame.
 */
export function humanTrunkFeatureFrameCreate(
  origin: AutoMovieVector3Tuple,
  axis: AutoMovieVector3Tuple,
  up: AutoMovieVector3Tuple = [0, 1, 0],
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  // A zero direction stays zero.
  const a: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(axis) ??
    [0, 0, 0];
  const d: number = AutoMovieGeometrySolidVector.dot(up, a);
  const u: AutoMovieVector3Tuple =
    AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(up, AutoMovieGeometrySolidVector.scale(a, d))) ??
      [0, 0, 0];

  return {
    origin,
    axis: a,
    up: u,
    lateral: AutoMovieGeometrySolidVector.cross(a, u),
  };
}
