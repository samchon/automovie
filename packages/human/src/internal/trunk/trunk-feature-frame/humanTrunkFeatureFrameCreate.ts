import { AutoMovieEngineSolidVector } from "@automovie/engine";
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
  const a: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.unit(axis) ?? [0, 0, 0];
  const d: number = AutoMovieEngineSolidVector.dot(up, a);
  const u: AutoMovieVector3Tuple =
    AutoMovieEngineSolidVector.unit(AutoMovieEngineSolidVector.sub(up, AutoMovieEngineSolidVector.scale(a, d))) ?? [0, 0, 0];

  return {
    origin,
    axis: a,
    up: u,
    lateral: AutoMovieEngineSolidVector.cross(a, u),
  };
}
