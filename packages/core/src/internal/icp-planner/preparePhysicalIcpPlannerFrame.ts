import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/solver/AutoMovieCorePhysicalIcpPlanner";

/** Prepare the frame a double-support plan's end rides on. */
export function preparePhysicalIcpPlannerFrame(
  attachment: AutoMovieCorePhysicalIcpPlanner.IAttachment,
): (
  soles: AutoMovieCorePhysicalIcpPlanner.ISoles,
  middle: AutoMovieCorePhysicalPlanarPolygon.IFrame,
) => AutoMovieCorePhysicalPlanarPolygon.IFrame {
  return attachment === "midFeet"
    ? (_, middle) => middle
    : attachment === "left"
      ? (soles) => soles.left
      : (soles) => soles.right;
}
