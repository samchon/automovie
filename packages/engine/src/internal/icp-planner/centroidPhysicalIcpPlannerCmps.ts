import type { AutoMovieEnginePhysicalIcpPlannerCmps } from "../../physics/AutoMovieEnginePhysicalIcpPlannerCmps";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";

export function centroidPhysicalIcpPlannerCmps(foot: AutoMovieEnginePhysicalIcpPlannerCmps.IFoot): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
  return preparePlanarPolygonWorld(foot.frame)(
    planarPolygonCentroid(
      planarPolygonHull(foot.polygon),
    ),
  );
}
