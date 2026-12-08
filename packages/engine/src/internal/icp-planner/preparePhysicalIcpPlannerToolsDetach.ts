import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";

export function preparePhysicalIcpPlannerToolsDetach(
  frame: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
): (attached: AutoMovieEnginePhysicalIcpPlannerTools.IAttached) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
  const f: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = frame.forward;
  const world: (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor = preparePlanarPolygonWorld(
    frame,
  );
  return (attached: AutoMovieEnginePhysicalIcpPlannerTools.IAttached): AutoMovieEnginePhysicalIcpPlannerTools.IState => ({
    position: world(attached.position),
    velocity: {
      x: attached.velocity.x * f.x + attached.velocity.y * f.z,
      z: attached.velocity.x * f.z - attached.velocity.y * f.x,
    },
  });
}
