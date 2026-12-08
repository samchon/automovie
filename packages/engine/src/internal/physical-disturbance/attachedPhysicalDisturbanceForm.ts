import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";

/** Read the frame a double-support plan's end rides on. */
export function attachedPhysicalDisturbanceForm(
  attachment: AutoMovieEnginePhysicalIcpPlanner.IAttachment,
  middle: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
  soles: AutoMovieEnginePhysicalIcpPlanner.ISoles,
): AutoMovieEnginePhysicalPlanarPolygon.IFrame {
  return attachment === "midFeet"
    ? middle
    : attachment === "left"
      ? soles.left
      : soles.right;
}
