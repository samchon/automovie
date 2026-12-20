import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";

/**
 * Spherically interpolate admitted XYZW rotation channels on the shortest arc.
 */
export function prepareSlerpChannelValues(
  a: number[],
  b: number[],
): (u: number) => number[] {
  const interpolate: (u: number) => IAutoMovieQuaternion =
    AutoMovieGeometryQuaternion.prepareSlerp(
      { x: a[0]!, y: a[1]!, z: a[2]!, w: a[3]! },
      { x: b[0]!, y: b[1]!, z: b[2]!, w: b[3]! },
    );
  return (u: number): number[] => {
    const q: IAutoMovieQuaternion = interpolate(u);
    return [q.x, q.y, q.z, q.w];
  };
}
