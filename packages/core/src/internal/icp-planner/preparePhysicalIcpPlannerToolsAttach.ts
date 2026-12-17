import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";

export function preparePhysicalIcpPlannerToolsAttach(
  frame: AutoMovieCorePhysicalPlanarPolygon.IFrame,
): (
  state: AutoMovieCorePhysicalIcpPlannerTools.IState,
) => AutoMovieCorePhysicalIcpPlannerTools.IAttached {
  const f: AutoMovieCorePhysicalIcpPlannerTools.IFloor = frame.forward;
  const local: (
    point: AutoMovieCorePhysicalPlanarPolygon.ILocalPoint,
  ) => AutoMovieCorePhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonLocal(frame);
  return (
    state: AutoMovieCorePhysicalIcpPlannerTools.IState,
  ): AutoMovieCorePhysicalIcpPlannerTools.IAttached => ({
    position: local(state.position),
    velocity: {
      x: state.velocity.x * f.x + state.velocity.z * f.z,
      y: state.velocity.x * f.z - state.velocity.z * f.x,
    },
  });
}
