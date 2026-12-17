import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlannerCmps } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerCmps";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { preparePlanarPolygonProject } from "../planar-polygon/preparePlanarPolygonProject";
import { shrinkPlanarPolygon } from "../planar-polygon/shrinkPlanarPolygon";
import type { IPhysicalIcpPlannerCmpsConstrainBounds } from "./IPhysicalIcpPlannerCmpsConstrainBounds";

/**
 * Prepare a pivot constrained to the foot, in the sole frame.
 *
 * The foot's centroid plus the step-length share toward the considered point
 * and the offset, clamped forward, is projected onto the foot shrunk by the
 * safe distance (`constrainCMPAccordingToSupportPolygonAndUserOffsets`
 * l.743-760).
 */
export function preparePhysicalIcpPlannerCmpsConstrain(
  hull: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  parameters: AutoMovieCorePhysicalIcpPlannerCmps.IParameters,
): (
  consider: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  offset: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  bounds: IPhysicalIcpPlannerCmpsConstrainBounds,
) => AutoMovieCorePhysicalPlanarPolygon.IPoint {
  const center: AutoMovieCorePhysicalPlanarPolygon.IPoint = planarPolygonCentroid(
    hull,
  );
  const project: (
    point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieCorePhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonProject(
      shrinkPlanarPolygon(hull, parameters.safeDistance),
    );
  return (
    consider: AutoMovieCorePhysicalPlanarPolygon.IPoint,
    offset: AutoMovieCorePhysicalPlanarPolygon.IPoint,
    bounds: IPhysicalIcpPlannerCmpsConstrainBounds,
  ): AutoMovieCorePhysicalPlanarPolygon.IPoint => {
    const forward: number = Math.min(
      Math.max(
        parameters.stepLengthFactor * (consider.x - center.x) + offset.x,
        bounds.min,
      ),
      bounds.max,
    );
    return project({ x: center.x + forward, y: center.y + offset.y });
  };
}
