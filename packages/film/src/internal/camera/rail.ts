import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySpatialPath,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerQueryContext,
  IAutoMovieRigidTransform,
  IAutoMovieShotPath,
} from "@automovie/interface";

import { railTrack } from "./railTrack";

/**
 * Prepare a spatial rail sampler that resolves distance on the film clock
 * before looking up the spatial frame without clamping authored travel.
 *
 * @reference [Godot](https://github.com/godotengine/godot): the distance resolved
 * before the frame of a curve
 */
export function rail(
  input: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotPath>,
  origin: number = 0,
): ((
  second: number,
  side?: AutoMovieCompilerSide,
) => IAutoMovieRigidTransform | null) | null {
  const path: ReturnType<typeof AutoMovieGeometrySpatialPath.prepare> = AutoMovieGeometrySpatialPath.prepare(
    input.path,
  );
  const { keys, rotation } = input;
  const track: ReturnType<typeof railTrack> = railTrack(input, origin);
  if (
    !path ||
    !track ||
    keys.some((key): boolean => key.distance < 0 || key.distance > path.length)
  )
    return null;
  return (
    second: number,
    side?: AutoMovieCompilerSide,
  ): IAutoMovieRigidTransform | null => {
    const distance: number | null = track.distance(second, side);
    if (distance === null) return null;
    const frame: IAutoMovieRigidTransform = path.at(distance);
    return { position: frame.position, rotation: rotation ??
      AutoMovieGeometryQuaternion.multiply(frame.rotation, { x: 0, y: 1, z: 0, w: 0 }) };
  };
}
