import type { AutoMovieEnginePhysicalIcpPlannerCmps } from "../../physics/AutoMovieEnginePhysicalIcpPlannerCmps";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { shrinkPlanarPolygon } from "../planar-polygon/shrinkPlanarPolygon";
import type { IPhysicalIcpPlannerCmpsConstrainBounds } from "./IPhysicalIcpPlannerCmpsConstrainBounds";
import { preparePlanarPolygonProject } from "../planar-polygon/preparePlanarPolygonProject";

/**
 * Prepare a pivot constrained to the foot, in the sole frame.
 *
 * The foot's centroid plus the step-length share toward the considered point
 * and the offset, clamped forward, is projected onto the foot shrunk by the
 * safe distance (`constrainCMPAccordingToSupportPolygonAndUserOffsets`
 * l.743-760).
 */
export function preparePhysicalIcpPlannerCmpsConstrain(
  hull: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  parameters: AutoMovieEnginePhysicalIcpPlannerCmps.IParameters,
): (
  consider: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  offset: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  bounds: IPhysicalIcpPlannerCmpsConstrainBounds,
) => AutoMovieEnginePhysicalPlanarPolygon.IPoint {
  const center: AutoMovieEnginePhysicalPlanarPolygon.IPoint = planarPolygonCentroid(
    hull,
  );
  const project: (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonProject(
      shrinkPlanarPolygon(hull, parameters.safeDistance),
    );
  return (
    consider: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    offset: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    bounds: IPhysicalIcpPlannerCmpsConstrainBounds,
  ): AutoMovieEnginePhysicalPlanarPolygon.IPoint => {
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
