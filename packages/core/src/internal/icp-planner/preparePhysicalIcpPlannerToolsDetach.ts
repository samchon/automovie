import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";

export function preparePhysicalIcpPlannerToolsDetach(
  frame: AutoMovieCorePhysicalPlanarPolygon.IFrame,
): (
  attached: AutoMovieCorePhysicalIcpPlannerTools.IAttached,
) => AutoMovieCorePhysicalIcpPlannerTools.IState {
  const f: AutoMovieCorePhysicalIcpPlannerTools.IFloor = frame.forward;
  const world: (
    point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieCorePhysicalIcpPlannerTools.IFloor = preparePlanarPolygonWorld(
    frame,
  );
  return (
    attached: AutoMovieCorePhysicalIcpPlannerTools.IAttached,
  ): AutoMovieCorePhysicalIcpPlannerTools.IState => ({
    position: world(attached.position),
    velocity: {
      x: attached.velocity.x * f.x + attached.velocity.y * f.z,
      z: attached.velocity.x * f.z - attached.velocity.y * f.x,
    },
  });
}
