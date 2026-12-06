import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";

/**
 * Sign a user offset's inside part for the side.
 *
 * As `setSymmetricEntryCMPConstantOffsets` l.262-280 (`negateIfLeftSide`).
 */
export function insidePhysicalIcpPlannerCmps(
  side: "left" | "right",
  offset: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
): AutoMovieEnginePhysicalPlanarPolygon.IPoint {
  return { x: offset.x, y: side === "left" ? -offset.y : offset.y };
}
