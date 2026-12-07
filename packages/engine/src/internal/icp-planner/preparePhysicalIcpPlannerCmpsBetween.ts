import type { AutoMovieEnginePhysicalIcpPlannerCmps } from "../../physics/AutoMovieEnginePhysicalIcpPlannerCmps";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { centroidPhysicalIcpPlannerCmps } from "./centroidPhysicalIcpPlannerCmps";
import { interpolatePhysicalIcpPlannerTools } from "./interpolatePhysicalIcpPlannerTools";

export function preparePhysicalIcpPlannerCmpsBetween(
  first: AutoMovieEnginePhysicalIcpPlannerCmps.IFoot,
  parameters: AutoMovieEnginePhysicalIcpPlannerCmps.IParameters,
): (second: AutoMovieEnginePhysicalIcpPlannerCmps.IFoot) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
  const a: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = centroidPhysicalIcpPlannerCmps(first);
  const local: (
    point: AutoMovieEnginePhysicalPlanarPolygon.ILocalPoint,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonLocal(first.frame);
  const world: (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld(first.frame);
  const chicken: number = Math.min(Math.max(parameters.chicken, 0.0), 1.0);
  const early: boolean = chicken <= 0.5;
  const toMiddle: number = chicken * 2.0;
  const toSecond: number = (chicken - 0.5) * 2.0;
  return (second: AutoMovieEnginePhysicalIcpPlannerCmps.IFoot): AutoMovieEnginePhysicalIcpPlannerTools.IFloor => {
    const b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = centroidPhysicalIcpPlannerCmps(second);
    const fromSecond: (
      point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
      preparePlanarPolygonWorld(second.frame);

    // The joint hull in the first sole's frame, a rigid copy of the
    // reference's world hull.
    const joint: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = planarPolygonHull([
      ...first.polygon,
      ...second.polygon.map(
        (p: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalPlanarPolygon.IPoint =>
          local(fromSecond(p)),
      ),
    ]);
    const middle: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = world(
      planarPolygonCentroid(joint),
    );
    return early
      ? interpolatePhysicalIcpPlannerTools(
          a,
          middle,
          toMiddle,
        )
      : interpolatePhysicalIcpPlannerTools(
          middle,
          b,
          toSecond,
        );
  };
}
