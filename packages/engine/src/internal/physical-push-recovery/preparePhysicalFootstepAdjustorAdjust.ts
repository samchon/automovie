import type { AutoMovieEnginePhysicalFootstepAdjustor } from "../../physics/AutoMovieEnginePhysicalFootstepAdjustor";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePlanarPolygonIntersect } from "../planar-polygon/preparePlanarPolygonIntersect";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { scalePlanarPolygon } from "../planar-polygon/scalePlanarPolygon";
import { PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE } from "./PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE";
import { PHYSICAL_FOOTSTEP_ADJUSTOR_SHRINK_TOUCHDOWN_POLYGON_FACTOR } from "./PHYSICAL_FOOTSTEP_ADJUSTOR_SHRINK_TOUCHDOWN_POLYGON_FACTOR";
import { preparePlanarPolygonProject } from "../planar-polygon/preparePlanarPolygonProject";

export function preparePhysicalFootstepAdjustorAdjust(
  prepared: AutoMovieEnginePhysicalFootstepAdjustor.IPrepareInput,
): (input: AutoMovieEnginePhysicalFootstepAdjustor.IInput) => AutoMovieEnginePhysicalFootstepAdjustor.IResult {
  const { support, region }: AutoMovieEnginePhysicalFootstepAdjustor.IPrepareInput = prepared;
  if (region.length === 0)
    return (input: AutoMovieEnginePhysicalFootstepAdjustor.IInput): AutoMovieEnginePhysicalFootstepAdjustor.IResult => ({
      position: { ...input.position },
      adjusted: false,
    });

  // The region's boundary beyond its centroid, away from the support
  // (l.120-147).
  const centroid: AutoMovieEnginePhysicalPlanarPolygon.IPoint = planarPolygonCentroid(
    region,
  );
  const dx: number = centroid.x - support.x;
  const dy: number = centroid.y - support.y;
  const length: number = Math.hypot(dx, dy);
  const far: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
    x:
      centroid.x +
      (dx / length) *
        PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE,
    y:
      centroid.y +
      (dy / length) *
        PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE,
  };
  const moved: AutoMovieEnginePhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonProject(region)(far);
  return (input: AutoMovieEnginePhysicalFootstepAdjustor.IInput): AutoMovieEnginePhysicalFootstepAdjustor.IResult => {
    // The touchdown outline shrunk to half about the footstep (l.156-166)
    // meets the region: the footstep stays (l.89-100).
    const touchdown: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = planarPolygonHull(
      scalePlanarPolygon(
        input.outline,
        input.position,
        PHYSICAL_FOOTSTEP_ADJUSTOR_SHRINK_TOUCHDOWN_POLYGON_FACTOR,
      ),
    );
    return preparePlanarPolygonIntersect(touchdown)(region)
      .length > 0
      ? { position: { ...input.position }, adjusted: false }
      : { position: { ...moved }, adjusted: true };
  };
}
