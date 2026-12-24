import type {
  IAutoMovieOrientedPlane,
  IAutoMoviePreparedSurfaceFrame,
  IAutoMovieSurfaceFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { normalizeSurfaceFrame } from "./normalizeSurfaceFrame";
import { place } from "./place";

/**
 * Place prepared rigid points in a destination metre frame.
 *
 * Supply all finite offsets in original order. The normalized heading
 * and plane normal determine the basis, and the target origin provides the
 * centroid. Retain the distances and return newly owned points. An
 * invalid basis or unrepresentable placement raises an error. The result
 * supplies rigid points for the caller's separate support and reach checks.
 */
export function placeSurfaceFrame(
  prepared: IAutoMoviePreparedSurfaceFrame,
  target: IAutoMovieSurfaceFrame,
): IAutoMovieVector3[] {
  const basis: IAutoMovieOrientedPlane = normalizeSurfaceFrame(target);
  return prepared.offsets.map(
    (point: Readonly<IAutoMovieVector3>): IAutoMovieVector3 => {
      const out: IAutoMovieVector3 = {
        x: place(basis.origin.x, [
          point.x * basis.x.x,
          point.y * basis.y.x,
          point.z * basis.normal.x,
        ]),
        y: place(basis.origin.y, [
          point.x * basis.x.y,
          point.y * basis.y.y,
          point.z * basis.normal.y,
        ]),
        z: place(basis.origin.z, [
          point.x * basis.x.z,
          point.y * basis.y.z,
          point.z * basis.normal.z,
        ]),
      };
      return out;
    },
  );
}
