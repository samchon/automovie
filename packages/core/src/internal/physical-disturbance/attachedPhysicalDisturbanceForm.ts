import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/solver/AutoMovieCorePhysicalIcpPlanner";

/** Read the frame a double-support plan's end rides on. */
export function attachedPhysicalDisturbanceForm(
  attachment: AutoMovieCorePhysicalIcpPlanner.IAttachment,
  middle: AutoMovieCorePhysicalPlanarPolygon.IFrame,
  soles: AutoMovieCorePhysicalIcpPlanner.ISoles,
): AutoMovieCorePhysicalPlanarPolygon.IFrame {
  return attachment === "midFeet"
    ? middle
    : attachment === "left"
      ? soles.left
      : soles.right;
}
