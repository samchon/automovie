import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";

/**
 * The scaled distance of an offset from the axis: one on the surface, less
 * inside.
 *
 * @param section The section.
 * @param offset The point minus its nearest axis point, metres.
 * @param lateral The barrel's unit lateral direction.
 * @returns The offset's lateral share over the half-width and its remaining
 *   share over the half-depth, combined in quadrature.
 */
export function normQuadrupedBarrel(
  section: IQuadrupedBarrelSection,
  offset: IAutoMovieVector3,
  lateral: IAutoMovieVector3,
): number {
  const x: number =
    offset.x * lateral.x + offset.y * lateral.y + offset.z * lateral.z;
  const rest: number = Math.sqrt(
    Math.max(
      0,
      offset.x * offset.x + offset.y * offset.y + offset.z * offset.z - x * x,
    ),
  );
  return Math.hypot(x / section.halfWidth, rest / section.halfDepth);
}
