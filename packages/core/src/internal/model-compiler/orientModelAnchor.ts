import type {
  IAutoMovieQuaternion,
  IAutoMovieSweepFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionFromBasis } from "../rotation/rotationOperations/quaternionFromBasis";
import { normalizeSurfaceFrame } from "../surface-placement/normalizeSurfaceFrame";

/** Two directions, the second one possibly named as an axis kept exact. */
export interface IModelFacing {
  readonly out: IAutoMovieVector3;
  readonly along?: IAutoMovieVector3 | "x" | "y" | "z";
}

/**
 * The turn that faces `+Y` along `out` and `+X` along `along` made square to
 * it, as `Plane.__init__` of build123d `fce780c8c0`
 * (`src/build123d/geometry.py`) makes `x_dir` square to `z_dir`.
 *
 * @param axis Reads an axis of the part in the axes `out` is given in.
 * @throws {Error} If the two directions are parallel or zero.
 */
export function orientModelAnchor(
  facing: IModelFacing,
  axis: (name: "x" | "y" | "z") => IAutoMovieVector3,
): IAutoMovieQuaternion {
  const { out, along } = facing;
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  if (typeof along === "string") {
    const exact: IAutoMovieSweepFrame = normalizeSurfaceFrame({
      origin,
      normal: axis(along),
      forward: out,
    });
    return quaternionFromBasis(exact.normal, exact.x, exact.y);
  }
  const frame: IAutoMovieSweepFrame = normalizeSurfaceFrame({
    origin,
    normal: out,
    forward: along ?? { x: 1, y: 0, z: 0 },
  });
  return quaternionFromBasis(frame.x, frame.normal, {
    x: -frame.y.x,
    y: -frame.y.y,
    z: -frame.y.z,
  });
}
