import type {
  IAutoMovieOrientedPlane,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionFromBasis } from "../../rotation/rotationOperations/quaternionFromBasis";
import { normalizeSurfaceFrame } from "../../surface-placement/normalizeSurfaceFrame";
import { normalize } from "../../vectors/vector3/normalize";
import { perpendicularFrame } from "../perpendicularFrame";
import { of } from "./of";

/**
 * A frame whose `+Y` runs along `out` and whose `+X` runs along `along` made
 * square to it, as `Plane.__init__` of build123d `fce780c8c0`
 * (`src/build123d/geometry.py`) makes `x_dir` square to `z_dir`.
 *
 * Without `along`, `+X` is the first vector of the basis by Duff et al.
 * (2017) in {@link perpendicularFrame}.
 *
 * @reference [build123d](https://github.com/build123d/build123d): the frame of a plane
 * @throws {Error} If a direction is zero or the two are parallel.
 */
export function facing(
  at: IAutoMovieVector3,
  out: IAutoMovieVector3,
  along?: IAutoMovieVector3,
): IAutoMovieTransform {
  if (along === undefined) {
    const normal: IAutoMovieVector3 = normalize({ x: out.x, y: out.y, z: out.z });
    if (normal.x === 0 && normal.y === 0 && normal.z === 0)
      throw new Error("Surface frame requires nonzero independent directions.");
    // Duff's pair already spans the plane perpendicular to the unit normal.
    const { u, v } = perpendicularFrame(normal);
    return of(
      { ...at },
      quaternionFromBasis(u, normal, { x: -v.x, y: -v.y, z: -v.z }),
    );
  }
  const frame: IAutoMovieOrientedPlane = normalizeSurfaceFrame({
    origin: at,
    normal: out,
    forward: along,
  });
  return of(
    frame.origin,
    quaternionFromBasis(frame.x, frame.normal, {
      x: -frame.y.x,
      y: -frame.y.y,
      z: -frame.y.z,
    }),
  );
}
