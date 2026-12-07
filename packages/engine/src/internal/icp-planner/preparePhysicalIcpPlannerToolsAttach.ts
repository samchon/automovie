import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";

export function preparePhysicalIcpPlannerToolsAttach(
  frame: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
): (state: AutoMovieEnginePhysicalIcpPlannerTools.IState) => AutoMovieEnginePhysicalIcpPlannerTools.IAttached {
  const f: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = frame.forward;
  const local: (
    point: AutoMovieEnginePhysicalPlanarPolygon.ILocalPoint,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonLocal(frame);
  return (state: AutoMovieEnginePhysicalIcpPlannerTools.IState): AutoMovieEnginePhysicalIcpPlannerTools.IAttached => ({
    position: local(state.position),
    velocity: {
      x: state.velocity.x * f.x + state.velocity.z * f.z,
      y: state.velocity.x * f.z - state.velocity.z * f.x,
    },
  });
}
