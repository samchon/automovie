import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import { add } from "../../vectors/vector3/add";
import { addScaled } from "../../vectors/vector3/addScaled";
import { normalize } from "../../vectors/vector3/normalize";
import { subtract } from "../../vectors/vector3/subtract";

/**
 * Sphere-trace a bounded ray to the first surface of a signed distance field.
 *
 * Hart 1996, "Sphere tracing": each step advances by the read distance; the
 * normal is the field's central difference at the hit. Every step is longer
 * than the tolerance, so a ray ends after at most `reach / tolerance` reads;
 * one that runs along a surface needs the most. A step too short to move the
 * point in binary64 ends on the surface.
 */
export function castPhysicalShapeRay<
  Sample extends AutoMovieGeometryPhysicalShapeRay.ISample,
>(
  read: (point: IAutoMovieVector3) => Sample,
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  reach: number,
  tolerance: number,
): AutoMovieGeometryPhysicalShapeRay.IHit<Sample> | undefined {
  const along: IAutoMovieVector3 = normalize(direction);
  let travelled: number = 0;
  while (travelled <= reach && travelled < Infinity) {
    const point: IAutoMovieVector3 = addScaled(from, along, travelled);
    const sample: Sample = read(point);
    const next: number = travelled + sample.distance;
    if (sample.distance <= tolerance || next === travelled) {
      // The step between the error of a wide difference and the rounding of a narrow one.
      // A zero tolerance at the origin still needs two distinct probes.
      const probe: number = Math.max(
        Number.MIN_VALUE,
        tolerance,
        Math.sqrt(Number.EPSILON) *
          Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)),
      );
      function slope(axis: IAutoMovieVector3): number {
        return (
          read(add(point, axis)).distance - read(subtract(point, axis)).distance
        );
      }
      return {
        point,
        normal: normalize({
          x: slope({ x: probe, y: 0, z: 0 }),
          y: slope({ x: 0, y: probe, z: 0 }),
          z: slope({ x: 0, y: 0, z: probe }),
        }),
        sample,
      };
    }
    travelled = next;
  }
  return undefined;
}
