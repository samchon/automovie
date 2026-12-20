import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import { add } from "../../vectors/vector3/add";
import { addScaled } from "../../vectors/vector3/addScaled";
import { normalize } from "../../vectors/vector3/normalize";
import { subtract } from "../../vectors/vector3/subtract";
import { PHYSICAL_SHAPE_RAY_PROBES } from "./PHYSICAL_SHAPE_RAY_PROBES";
import { PHYSICAL_SHAPE_RAY_STEPS } from "./PHYSICAL_SHAPE_RAY_STEPS";
import { PHYSICAL_SHAPE_RAY_TOLERANCE } from "./PHYSICAL_SHAPE_RAY_TOLERANCE";

/**
 * Sphere-trace a bounded ray to the first surface of a signed distance field.
 *
 * Hart 1996, "Sphere tracing": each step advances by the read distance; the
 * normal is the field's central difference at the hit.
 */
export function castPhysicalShapeRay<
  Sample extends AutoMovieGeometryPhysicalShapeRay.ISample,
>(
  read: (point: IAutoMovieVector3) => Sample,
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  reach: number,
): AutoMovieGeometryPhysicalShapeRay.IHit<Sample> | undefined {
  const along: IAutoMovieVector3 = normalize(direction);
  let travelled: number = 0;
  for (let i: number = 0; i < PHYSICAL_SHAPE_RAY_STEPS; ++i) {
    const point: IAutoMovieVector3 = addScaled(from, along, travelled);
    const sample: Sample = read(point);
    if (sample.distance <= PHYSICAL_SHAPE_RAY_TOLERANCE) {
      function slope(axis: IAutoMovieVector3): number {
        return (
          read(add(point, axis)).distance - read(subtract(point, axis)).distance
        );
      }
      return {
        point,
        normal: normalize({
          x: slope(PHYSICAL_SHAPE_RAY_PROBES[0]),
          y: slope(PHYSICAL_SHAPE_RAY_PROBES[1]),
          z: slope(PHYSICAL_SHAPE_RAY_PROBES[2]),
        }),
        sample,
      };
    }
    travelled += sample.distance;
    if (travelled > reach) return undefined;
  }
  return undefined;
}
