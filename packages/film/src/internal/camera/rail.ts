import { AutoMovieGeometryQuaternion, AutoMovieGeometrySpatialPath } from "@automovie/geometry";
import type { IAutoMovieCompilerQueryContext, IAutoMovieRigidTransform, IAutoMovieShotPath } from "@automovie/interface";

import type { IKeySegment } from "./IKeySegment";
import { prepareKeyTrack } from "./prepareKeyTrack";

// Godot 7c97c297793c curve.cpp:1927–1962. Resolve distance on the shot
// clock before looking up the spatial frame. Never clamp authored travel.
export function rail(input: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotPath>):
  ((second: number) => IAutoMovieRigidTransform | null) | null {
  const path: ReturnType<typeof AutoMovieGeometrySpatialPath.prepare> = AutoMovieGeometrySpatialPath.prepare(input.path);
  const { keys, rotation, outside } = input;
  const track: ReturnType<typeof prepareKeyTrack> = prepareKeyTrack(keys);
  if (!path || !track || keys.some((key): boolean => key.distance < 0 || key.distance > path.length)) return null;
  return (second: number): IAutoMovieRigidTransform | null => {
    if (outside !== "hold" && (second < keys[0]!.seconds || second > keys[keys.length - 1]!.seconds)) return null;
    const { from, to, share }: IKeySegment = track(second);
    const start: number = keys[from]!.distance;
    const frame: IAutoMovieRigidTransform = path.at(start + (keys[to]!.distance - start) * share);
    return { position: frame.position, rotation: rotation ??
      AutoMovieGeometryQuaternion.multiply(frame.rotation, { x: 0, y: 1, z: 0, w: 0 }) };
  };
}
