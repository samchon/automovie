import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalFootstepAdjustor } from "../../physics/dynamics/AutoMovieCorePhysicalFootstepAdjustor";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonIntersect } from "../planar-polygon/preparePlanarPolygonIntersect";
import { preparePlanarPolygonProject } from "../planar-polygon/preparePlanarPolygonProject";
import { scalePlanarPolygon } from "../planar-polygon/scalePlanarPolygon";
import { PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE } from "./PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE";
import { PHYSICAL_FOOTSTEP_ADJUSTOR_SHRINK_TOUCHDOWN_POLYGON_FACTOR } from "./PHYSICAL_FOOTSTEP_ADJUSTOR_SHRINK_TOUCHDOWN_POLYGON_FACTOR";

export function preparePhysicalFootstepAdjustorAdjust(
  prepared: AutoMovieCorePhysicalFootstepAdjustor.IPrepareInput,
): (
  input: AutoMovieCorePhysicalFootstepAdjustor.IInput,
) => AutoMovieCorePhysicalFootstepAdjustor.IResult {
  const { support, region }: AutoMovieCorePhysicalFootstepAdjustor.IPrepareInput = prepared;
  if (region.length === 0)
    return (
      input: AutoMovieCorePhysicalFootstepAdjustor.IInput,
    ): AutoMovieCorePhysicalFootstepAdjustor.IResult => ({
      position: { ...input.position },
      adjusted: false,
    });

  // The region's boundary beyond its centroid, away from the support
  // (l.120-147).
  const centroid: AutoMovieCorePhysicalPlanarPolygon.IPoint = planarPolygonCentroid(
    region,
  );
  const dx: number = centroid.x - support.x;
  const dy: number = centroid.y - support.y;
  const length: number = Math.hypot(dx, dy);
  const far: AutoMovieCorePhysicalPlanarPolygon.IPoint = {
    x:
      centroid.x +
      (dx / length) *
        PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE,
    y:
      centroid.y +
      (dy / length) *
        PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE,
  };
  const moved: AutoMovieCorePhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonProject(region)(far);
  return (
    input: AutoMovieCorePhysicalFootstepAdjustor.IInput,
  ): AutoMovieCorePhysicalFootstepAdjustor.IResult => {
    // The touchdown outline shrunk to half about the footstep (l.156-166)
    // meets the region: the footstep stays (l.89-100).
    const touchdown: AutoMovieCorePhysicalPlanarPolygon.IPoint[] = planarPolygonHull(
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
