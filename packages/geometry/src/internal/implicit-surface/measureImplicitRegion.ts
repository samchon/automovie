import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { evaluateHermiteField } from "./evaluateHermiteField";

/**
 * Measure how far some vertices lie from the surface of a fitted region.
 *
 * A fit meets the skin at its sampled centres alone. From each vertex this walks down the slope of
 * the field by Newton steps. A step that does not bring the value nearer to zero is halved.
 * A last projection onto the tangent plane can remove sideways drift when the field confirms
 * that point too. The walk estimates the distance to one zero, which may differ from the nearest zero.
 *
 * @param region A region as it was fitted.
 * @param positions Positions in the frame of the fit, `[x, y, z, ...]`, metres.
 * @param vertices The vertices to measure, such as those of the region that its cut keeps.
 * @returns The greatest estimated distance in metres, or `Infinity` when a walk fails.
 */
export function measureImplicitRegion(
  region: IAutoMovieImplicitRegion,
  positions: ArrayLike<number>,
  vertices: ArrayLike<number>,
): number {
  if (vertices.length === 0) return 0;
  const gradient: Float64Array = new Float64Array(3);
  let greatest: number = 0;
  for (let at: number = 0; at < vertices.length; ++at) {
    const start: number = 3 * vertices[at]!;
    greatest = Math.max(greatest, walk(positions[start]!, positions[start + 1]!, positions[start + 2]!));
    if (greatest === Infinity) return Infinity;
  }
  return greatest;

  function walk(x0: number, y0: number, z0: number): number {
    let [x, y, z]: [number, number, number] = [x0, y0, z0];
    let value: number = evaluateHermiteField(region, x, y, z, gradient);
    for (let step: number = 0; step < STEPS; ++step) {
      const slope: number = hypotBinary64(gradient[0]!, gradient[1]!, gradient[2]!);
      // The first-order distance that is left.
      const left: number = value === 0 ? 0 : Math.abs(value) / slope;
      if (left <= END * region.radius) {
        const distance: number = hypotBinary64(x - x0, y - y0, z - z0) + left;
        if (distance <= END * region.radius || slope === 0) return distance;
        const nx: number = gradient[0]! / slope;
        const ny: number = gradient[1]! / slope;
        const nz: number = gradient[2]! / slope;
        const along: number = (x - x0) * nx + (y - y0) * ny + (z - z0) * nz - value / slope;
        if (distance - Math.abs(along) <= END * region.radius) return distance;
        const check: number = evaluateHermiteField(
          region, x0 + along * nx, y0 + along * ny, z0 + along * nz, gradient,
        );
        const error: number = check === 0 ? 0 : Math.abs(check) / hypotBinary64(gradient[0]!, gradient[1]!, gradient[2]!);
        return error <= END * region.radius ? Math.abs(along) + error : distance;
      }
      // A zero gradient away from the surface or an overflowing quotient stops the walk.
      if (slope === 0 || left === Infinity || slope === Infinity) return Infinity;
      const [wayX, wayY, wayZ]: [number, number, number] = [
        gradient[0]! / slope, gradient[1]! / slope, gradient[2]! / slope,
      ];
      let length: number = Math.sign(value) * Math.min(left, region.radius / 8);
      while (Math.abs(length) > END * region.radius) {
        const next: number = evaluateHermiteField(
          region, x - length * wayX, y - length * wayY, z - length * wayZ, gradient,
        );
        if (Math.abs(next) < Math.abs(value)) {
          [x, y, z, value] = [x - length * wayX, y - length * wayY, z - length * wayZ, next];
          break;
        }
        length /= 2;
      }
      if (Math.abs(length) <= END * region.radius) return Infinity;
    }
    return Infinity;
  }
}

/** Share of the support at which a walk ends. A support of a metre leaves a micrometre, which the answer counts in. */
const END: number = 1e-6;

/** Newton's steps double the digits once they are near, and eight cross the support. */
const STEPS: number = 64;
