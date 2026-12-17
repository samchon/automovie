import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";

/**
 * Whether the plan's rate is zero.
 *
 * Its squared norm is under the square of (1e-5)^2
 * (`ICPControllerHelper.isStationary` l.20, l.78-81).
 */
export function stationaryPhysicalIcpController(
  velocity: AutoMovieCorePhysicalPlanarPolygon.IPoint,
): boolean {
  const epsilon: number = 1e-5 * 1e-5;
  return velocity.x * velocity.x + velocity.y * velocity.y < epsilon * epsilon;
}
