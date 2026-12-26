import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanFaceLandmarks } from "./IHumanFaceLandmarks";

/**
 * Arc across the face of a rest point about the unwrapping axis, millimetres,
 * positive on the wearer's right. The second coordinate is the height.
 *
 * @reference [UMA](https://github.com/umasteeringgroup/UMA): the unwrapping of a face,
 *   ported
 */
export function unwrapHumanFacePoint(
  face: Pick<IHumanFaceLandmarks, "axis" | "radius">,
  x: number,
  z: number,
): number {
  return 1000 * face.radius * AutoMovieGeometryMath.atan2(z, x - face.axis);
}
