import type { AutoMovieCorePhysicalIcpPlannerCmps } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerCmps";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";

export function centroidPhysicalIcpPlannerCmps(
  foot: AutoMovieCorePhysicalIcpPlannerCmps.IFoot,
): AutoMovieCorePhysicalIcpPlannerTools.IFloor {
  return preparePlanarPolygonWorld(foot.frame)(
    planarPolygonCentroid(planarPolygonHull(foot.polygon)),
  );
}
