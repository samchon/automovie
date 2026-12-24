import {
  type IAutoMovieGeometryError,
  type IAutoMoviePhysicalHullFaces,
  type IAutoMovieResult,
  type IAutoMovieVector3,
} from "@automovie/interface";

import {
  MOTION_KEY_ZERO,
  compareMotionKeyFractions,
} from "../exact-polynomials/motionKeyFraction";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { type IPlane } from "./IPlane";
import { type IPoint } from "./IPoint";
import { type Scalar } from "./Scalar";
import { add } from "./add";
import { cross } from "./cross";
import { dot } from "./dot";
import { subtract } from "./subtract";

/**
 * Exact plane that supports the hull along one of its faces.
 *
 * The corners of a turned face lie on one plane only up to their rounding. The
 * normal is the exact area vector of the whole loop, and the plane passes
 * through the hull corner furthest along it, so no corner lies in front of it.
 * It is the face's own plane when the loop is exactly planar.
 */
export function supportPlane(
  face: IAutoMoviePhysicalHullFaces.IFace,
  authored: ReadonlyMap<IAutoMovieVector3, IPoint>,
): IAutoMovieResult<IPlane, IAutoMovieGeometryError, null> {
  const origin: IPoint = authored.get(face.loop[0]!)!;
  let normal: IPoint = {
    x: MOTION_KEY_ZERO,
    y: MOTION_KEY_ZERO,
    z: MOTION_KEY_ZERO,
  };
  for (let i: number = 1; i + 1 < face.loop.length; i++)
    normal = add(
      normal,
      cross(
        subtract(authored.get(face.loop[i]!)!, origin),
        subtract(authored.get(face.loop[i + 1]!)!, origin),
      ),
    );
  if (dot(normal, normal).numerator === 0n)
    return refuseGeometry(
      "mesh",
      "Convex fracture requires supporting faces of positive area.",
      { path: "$input.corners", value: face.loop },
    );
  let offset: Scalar = dot(normal, origin);
  for (const point of authored.values()) {
    const reach: Scalar = dot(normal, point);
    if (compareMotionKeyFractions(reach, offset) > 0) offset = reach;
  }
  return { success: true, value: { normal, offset } };
}
