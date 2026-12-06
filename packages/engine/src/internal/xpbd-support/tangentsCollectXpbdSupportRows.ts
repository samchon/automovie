import type { IAutoMovieVector3 } from "@automovie/interface";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { normalize as normalizeVector3 } from "../vectors/vector3/normalize";

/**
 * Two unit tangents completing a unit normal to a right-handed basis.
 */
export function tangentsCollectXpbdSupportRows(n: IAutoMovieVector3): IAutoMovieVector3[] {
  const seed: IAutoMovieVector3 =
    Math.abs(n.x) < Math.SQRT1_2
      ? { x: 1, y: 0, z: 0 }
      : { x: 0, y: 1, z: 0 };
  const t1: IAutoMovieVector3 = normalizeVector3(
    crossVector3(n, seed),
  );
  return [t1, crossVector3(n, t1)];
}
