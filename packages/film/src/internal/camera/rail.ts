import { AutoMovieGeometryQuaternion, AutoMovieGeometrySpatialPath } from "@automovie/geometry";
import type { IAutoMovieCompilerQueryContext, IAutoMovieRigidTransform, IAutoMovieShotPath } from "@automovie/interface";

// Godot 7c97c297793c curve.cpp:1927–1962. Resolve distance on the shot
// clock before looking up the spatial frame. Never clamp authored travel.
export function rail(input: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotPath>):
  ((second: number) => IAutoMovieRigidTransform | null) | null {
  const path: ReturnType<typeof AutoMovieGeometrySpatialPath.prepare> = AutoMovieGeometrySpatialPath.prepare(input.path);
  if (!path || input.keys.length < 2) return null;
  const { keys, rotation } = input;
  let previous: number = -Infinity;
  for (const key of keys) {
    if (key.distance < 0 || key.distance > path.length || key.seconds < 0 ||
      key.seconds <= previous) return null;
    previous = key.seconds;
  }
  return (second: number): IAutoMovieRigidTransform | null => {
    if (second < keys[0]!.seconds || second > previous) return null;
    let lo: number = 0;
    let hi: number = keys.length - 1;
    while (hi - lo > 1) {
      const mid: number = Math.floor((lo + hi) / 2);
      if (keys[mid]!.seconds <= second) lo = mid;
      else hi = mid;
    }
    const first: typeof keys[number] = keys[lo]!;
    const last: typeof keys[number] = keys[hi]!;
    // @todo `IAutoMovieShotPath.IKey` has no easing, and its contract refuses
    // every time outside the keys. Once a track declares both, its easing
    // shapes the travel here and the first and last key hold outside.
    const distance: number = second === last.seconds ? last.distance :
      first.distance + (last.distance - first.distance) * ((second - first.seconds) / (last.seconds - first.seconds));
    const frame: IAutoMovieRigidTransform = path.at(distance);
    return { position: frame.position, rotation: rotation ??
      AutoMovieGeometryQuaternion.multiply(frame.rotation, { x: 0, y: 1, z: 0, w: 0 }) };
  };
}
