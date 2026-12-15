import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";

/**
 * Sign a user offset's inside part for the side.
 *
 * As `setSymmetricEntryCMPConstantOffsets` l.262-280 (`negateIfLeftSide`).
 */
export function insidePhysicalIcpPlannerCmps(
  side: "left" | "right",
  offset: AutoMovieCorePhysicalPlanarPolygon.IPoint,
): AutoMovieCorePhysicalPlanarPolygon.IPoint {
  return { x: offset.x, y: side === "left" ? -offset.y : offset.y };
}
