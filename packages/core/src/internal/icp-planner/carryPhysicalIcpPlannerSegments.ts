import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlannerSegments } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerSegments";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerToolsDetach } from "./preparePhysicalIcpPlannerToolsDetach";

/** Carry the sole copies to the floor where the sole now is. */
export function carryPhysicalIcpPlannerSegments(
  copies: AutoMovieCorePhysicalIcpPlannerSegments.ICopies<
    AutoMovieCorePhysicalPlanarPolygon.IPoint,
    AutoMovieCorePhysicalIcpPlannerTools.IAttached
  >,
  sole: AutoMovieCorePhysicalPlanarPolygon.IFrame,
): AutoMovieCorePhysicalIcpPlannerSegments.ICopies<
  AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  AutoMovieCorePhysicalIcpPlannerTools.IState
> {
  const detach: (
    attached: AutoMovieCorePhysicalIcpPlannerTools.IAttached,
  ) => AutoMovieCorePhysicalIcpPlannerTools.IState =
    preparePhysicalIcpPlannerToolsDetach(sole);
  function point(
    p: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ): AutoMovieCorePhysicalIcpPlannerTools.IFloor {
    return detach({ position: p, velocity: { x: 0, y: 0 } }).position;
  }
  return {
    initialIcp: point(copies.initialIcp),
    initialCmp: point(copies.initialCmp),
    finalCmp: point(copies.finalCmp),
    start: detach(copies.start),
    end: detach(copies.end),
  };
}
