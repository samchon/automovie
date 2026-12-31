import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import { SolverRefusal } from "../../refusal/SolverRefusal";
import { add } from "../../vectors/vector3/add";
import { addScaled } from "../../vectors/vector3/addScaled";
import { normalize } from "../../vectors/vector3/normalize";
import { subtract } from "../../vectors/vector3/subtract";

/**
 * Sphere-trace a bounded ray to the first surface of a signed distance field.
 *
 * Hart 1996, "Sphere tracing": each step advances by the read distance; the
 * normal is the field's central difference at the hit. Each advancing sample
 * exceeds the tolerance. Stop if the travel no longer increases in binary64.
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
    const distance: number = sample.distance;
    if (distance <= tolerance) {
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
    if (travelled === reach) return undefined;
    const next: number = travelled + distance;
    if (next === travelled)
      throw new SolverRefusal("stalled", "The next ray step is below the spacing of representable travel.");
    travelled = next;
  }
  return undefined;
}
