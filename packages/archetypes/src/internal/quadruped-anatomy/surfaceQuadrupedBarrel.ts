import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";
import type { IQuadrupedBarrelSurface } from "./IQuadrupedBarrelSurface";
import { normQuadrupedBarrel } from "./normQuadrupedBarrel";

/**
 * Where a ray from the axis, across it, leaves the barrel's side.
 *
 * @param section The section.
 * @param lateral The barrel's unit lateral direction.
 * @param direction The ray's unit direction, across the axis.
 * @returns The distance from the axis along the ray, metres, and the
 *   surface's unit outward normal there.
 */
export function surfaceQuadrupedBarrel(
  section: IQuadrupedBarrelSection,
  lateral: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): IQuadrupedBarrelSurface {
  const reach: number = 1 / normQuadrupedBarrel(section, direction, lateral);
  const x: number =
    direction.x * lateral.x +
    direction.y * lateral.y +
    direction.z * lateral.z;
  // The gradient of the scaled norm at the point: the direction over the half-depth squared, plus the lateral share's excess curvature.
  const depth: number = 1 / (section.halfDepth * section.halfDepth);
  const across: number =
    x * (1 / (section.halfWidth * section.halfWidth) - depth);
  const normal: IAutoMovieVector3 = {
    x: direction.x * depth + lateral.x * across,
    y: direction.y * depth + lateral.y * across,
    z: direction.z * depth + lateral.z * across,
  };
  const length: number = Math.hypot(normal.x, normal.y, normal.z);
  return {
    reach,
    normal: {
      x: normal.x / length,
      y: normal.y / length,
      z: normal.z / length,
    },
  };
}
