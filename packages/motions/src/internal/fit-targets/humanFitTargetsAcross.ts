import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Two orthonormal transverse directions of a finite nonzero normal.
 */
export function humanFitTargetsAcross(
  normal: IAutoMovieVector3,
): [IAutoMovieVector3, IAutoMovieVector3] {
  const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(normal);
  const a: number = Math.abs(n.x);
  const b: number = Math.abs(n.y);
  const c: number = Math.abs(n.z);
  const basis: IAutoMovieVector3 =
    a <= b && a <= c
      ? { x: 1, y: 0, z: 0 }
      : b <= c
        ? { x: 0, y: 1, z: 0 }
        : { x: 0, y: 0, z: 1 };
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(n, basis),
  );
  return [u, AutoMovieEngineVector3.cross(n, u)];
}
