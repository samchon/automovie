import { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaneValueFrustum } from "./IPlaneValueFrustum";

/**
 * One of the six frustum half-spaces at a camera-local point, written so the
 * inside is `<= 0`: near, far, right, left, top, bottom in that order.
 */
export function planeValue(
  frustum: IPlaneValueFrustum,
  plane: number,
  point: IAutoMovieVector3,
): number {
  switch (plane) {
    case 0:
      return frustum.near + point.z;
    case 1:
      return -point.z - frustum.far;
    case 2:
      return point.x + frustum.crop.right * point.z * frustum.halfX;
    case 3:
      return -point.x - frustum.crop.left * point.z * frustum.halfX;
    case 4:
      return point.y + frustum.crop.top * point.z * frustum.halfY;
    default:
      return -point.y - frustum.crop.bottom * point.z * frustum.halfY;
  }
}
