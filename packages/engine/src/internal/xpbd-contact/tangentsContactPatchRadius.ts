import type { IAutoMovieVector3 } from "@automovie/interface";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { normalize as normalizeVector3 } from "../vectors/vector3/normalize";

/**
 * Two unit tangents completing a unit normal to a right-handed frame, the
 * first perpendicular to the normal's smallest component's axis.
 */
export function tangentsContactPatchRadius(
  normal: IAutoMovieVector3,
): [IAutoMovieVector3, IAutoMovieVector3] {
  const seed: IAutoMovieVector3 =
    Math.abs(normal.x) <= Math.abs(normal.y) &&
    Math.abs(normal.x) <= Math.abs(normal.z)
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(normal.y) <= Math.abs(normal.z)
        ? { x: 0, y: 1, z: 0 }
        : { x: 0, y: 0, z: 1 };
  const first: IAutoMovieVector3 = normalizeVector3(
    crossVector3(normal, seed),
  );
  return [first, crossVector3(normal, first)];
}
