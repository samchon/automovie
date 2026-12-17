import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlannerCmps } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerCmps";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { centroidPhysicalIcpPlannerCmps } from "./centroidPhysicalIcpPlannerCmps";
import { interpolatePhysicalIcpPlannerTools } from "./interpolatePhysicalIcpPlannerTools";

export function preparePhysicalIcpPlannerCmpsBetween(
  first: AutoMovieCorePhysicalIcpPlannerCmps.IFoot,
  parameters: AutoMovieCorePhysicalIcpPlannerCmps.IParameters,
): (
  second: AutoMovieCorePhysicalIcpPlannerCmps.IFoot,
) => AutoMovieCorePhysicalIcpPlannerTools.IFloor {
  const a: AutoMovieCorePhysicalIcpPlannerTools.IFloor = centroidPhysicalIcpPlannerCmps(
    first,
  );
  const local: (
    point: AutoMovieCorePhysicalPlanarPolygon.ILocalPoint,
  ) => AutoMovieCorePhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonLocal(first.frame);
  const world: (
    point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieCorePhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld(first.frame);
  const chicken: number = Math.min(Math.max(parameters.chicken, 0.0), 1.0);
  const early: boolean = chicken <= 0.5;
  const toMiddle: number = chicken * 2.0;
  const toSecond: number = (chicken - 0.5) * 2.0;
  return (
    second: AutoMovieCorePhysicalIcpPlannerCmps.IFoot,
  ): AutoMovieCorePhysicalIcpPlannerTools.IFloor => {
    const b: AutoMovieCorePhysicalIcpPlannerTools.IFloor = centroidPhysicalIcpPlannerCmps(
      second,
    );
    const fromSecond: (
      point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
    ) => AutoMovieCorePhysicalIcpPlannerTools.IFloor =
      preparePlanarPolygonWorld(second.frame);

    // The joint hull in the first sole's frame, a rigid copy of the
    // reference's world hull.
    const joint: AutoMovieCorePhysicalPlanarPolygon.IPoint[] = planarPolygonHull([
      ...first.polygon,
      ...second.polygon.map(
        (
          p: AutoMovieCorePhysicalPlanarPolygon.IPoint,
        ): AutoMovieCorePhysicalPlanarPolygon.IPoint =>
          local(fromSecond(p)),
      ),
    ]);
    const middle: AutoMovieCorePhysicalIcpPlannerTools.IFloor = world(
      planarPolygonCentroid(joint),
    );
    return early
      ? interpolatePhysicalIcpPlannerTools(a, middle, toMiddle)
      : interpolatePhysicalIcpPlannerTools(middle, b, toSecond);
  };
}
