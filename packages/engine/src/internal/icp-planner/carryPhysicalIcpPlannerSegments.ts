import type { AutoMovieEnginePhysicalIcpPlannerSegments } from "../../physics/AutoMovieEnginePhysicalIcpPlannerSegments";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePhysicalIcpPlannerToolsDetach } from "./preparePhysicalIcpPlannerToolsDetach";

/** Carry the sole copies to the floor where the sole now is. */
export function carryPhysicalIcpPlannerSegments(
  copies: AutoMovieEnginePhysicalIcpPlannerSegments.ICopies<
    AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    AutoMovieEnginePhysicalIcpPlannerTools.IAttached
  >,
  sole: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
): AutoMovieEnginePhysicalIcpPlannerSegments.ICopies<
  AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
  AutoMovieEnginePhysicalIcpPlannerTools.IState
> {
  const detach: (
    attached: AutoMovieEnginePhysicalIcpPlannerTools.IAttached,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IState =
    preparePhysicalIcpPlannerToolsDetach(sole);
  function point(p: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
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
