import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";

/** Prepare the frame a double-support plan's end rides on. */
export function preparePhysicalIcpPlannerFrame(
  attachment: AutoMovieEnginePhysicalIcpPlanner.IAttachment,
): (
  soles: AutoMovieEnginePhysicalIcpPlanner.ISoles,
  middle: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
) => AutoMovieEnginePhysicalPlanarPolygon.IFrame {
  return attachment === "midFeet"
    ? (_, middle) => middle
    : attachment === "left"
      ? (soles) => soles.left
      : (soles) => soles.right;
}
