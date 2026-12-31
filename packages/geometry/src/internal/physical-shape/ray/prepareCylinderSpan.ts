import type { IAutoMovieVector3 } from "@automovie/interface";

import { encloseSweptBall } from "./encloseSweptBall";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";
import { missesBall } from "./missesBall";
import { spanEndpointCylinder } from "./spanEndpointCylinder";

/**
 * Prepare the part of any line that lies inside a flat-ended cylinder.
 *
 * A line that is certain to miss the ball around the cylinder needs no exact number.
 *
 * @param a The centre of one end.
 * @param b The centre of the other end.
 * @param axis The unit direction from `a` to `b`.
 */
export function prepareCylinderSpan(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  radius: number,
): (
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  reach?: number,
) => IPhysicalShapeRaySpan | undefined {
  const around = encloseSweptBall(a, b, radius);
  return (from, along, reach = Infinity) =>
    missesBall({ from, along, fromError: 0, alongError: 0 }, around.centre, around.radius)
      ? undefined
      : spanEndpointCylinder(from, along, a, b, axis, radius, reach);
}
