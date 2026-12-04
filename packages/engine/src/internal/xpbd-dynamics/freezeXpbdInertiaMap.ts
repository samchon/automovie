import type { IAutoMovieVector3 } from "@automovie/interface";


/** Capture a world inertia map as a row-major matrix. */
export function freezeXpbdInertiaMap(
  map: (v: IAutoMovieVector3) => IAutoMovieVector3,
): number[] {
  const x: IAutoMovieVector3 = map({ x: 1, y: 0, z: 0 });
  const y: IAutoMovieVector3 = map({ x: 0, y: 1, z: 0 });
  const z: IAutoMovieVector3 = map({ x: 0, y: 0, z: 1 });
  return [x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z];
}
