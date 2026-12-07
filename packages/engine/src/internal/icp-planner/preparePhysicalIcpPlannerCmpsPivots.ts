import type { AutoMovieEnginePhysicalIcpPlannerCmps } from "../../physics/AutoMovieEnginePhysicalIcpPlannerCmps";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { planarPolygonArea } from "../planar-polygon/planarPolygonArea";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { insidePhysicalIcpPlannerCmps } from "./insidePhysicalIcpPlannerCmps";
import { preparePhysicalIcpPlannerCmpsConstrain } from "./preparePhysicalIcpPlannerCmpsConstrain";

export function preparePhysicalIcpPlannerCmpsPivots(foot: AutoMovieEnginePhysicalIcpPlannerCmps.IFoot, parameters: AutoMovieEnginePhysicalIcpPlannerCmps.IParameters): {
  entry(): AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  exit(): AutoMovieEnginePhysicalIcpPlannerCmps.IPreparedStep["exit"];
} {
  const hull: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = planarPolygonHull(
    foot.polygon,
  );
  const world: (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld(foot.frame);
  const constrain = preparePhysicalIcpPlannerCmpsConstrain(hull, parameters);
  function entry(): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return world(
      constrain(
        { x: 0, y: 0 },
        insidePhysicalIcpPlannerCmps(foot.side, parameters.entryOffset),
        parameters.entryBounds,
      ),
    );
  }
  function exit(): AutoMovieEnginePhysicalIcpPlannerCmps.IPreparedStep["exit"] {
    if (planarPolygonArea(hull) === 0.0) {
      const vertex = world(hull[0]!);
      return () => ({ ...vertex });
    }
    const local = preparePlanarPolygonLocal(foot.frame);
    const offset = insidePhysicalIcpPlannerCmps(
      foot.side,
      parameters.exitOffset,
    );
    const bounds = parameters.exitBounds;
    return (upcoming) => world(constrain(local(upcoming), offset, bounds));
  }
  return { entry, exit };
}
