import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlannerCmps } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerCmps";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { planarPolygonArea } from "../planar-polygon/planarPolygonArea";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { insidePhysicalIcpPlannerCmps } from "./insidePhysicalIcpPlannerCmps";
import { preparePhysicalIcpPlannerCmpsConstrain } from "./preparePhysicalIcpPlannerCmpsConstrain";

export function preparePhysicalIcpPlannerCmpsPivots(foot: AutoMovieCorePhysicalIcpPlannerCmps.IFoot, parameters: AutoMovieCorePhysicalIcpPlannerCmps.IParameters): {
  entry(): AutoMovieCorePhysicalIcpPlannerTools.IFloor;
  exit(): AutoMovieCorePhysicalIcpPlannerCmps.IPreparedStep["exit"];
} {
  const hull: AutoMovieCorePhysicalPlanarPolygon.IPoint[] = planarPolygonHull(
    foot.polygon,
  );
  const world: (
    point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieCorePhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld(foot.frame);
  const constrain = preparePhysicalIcpPlannerCmpsConstrain(hull, parameters);
  function entry(): AutoMovieCorePhysicalIcpPlannerTools.IFloor {
    return world(
      constrain(
        { x: 0, y: 0 },
        insidePhysicalIcpPlannerCmps(foot.side, parameters.entryOffset),
        parameters.entryBounds,
      ),
    );
  }
  function exit(): AutoMovieCorePhysicalIcpPlannerCmps.IPreparedStep["exit"] {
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
