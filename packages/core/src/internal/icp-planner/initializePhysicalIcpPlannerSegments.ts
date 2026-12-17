import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlannerSegments } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerSegments";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { PHYSICAL_ICP_PLANNER_SEGMENTS_MINIMUM_SPLINE_DURATION } from "./PHYSICAL_ICP_PLANNER_SEGMENTS_MINIMUM_SPLINE_DURATION";
import { preparePhysicalIcpPlannerToolsAttach } from "./preparePhysicalIcpPlannerToolsAttach";
import { preparePhysicalIcpPlannerToolsCapturePoint } from "./preparePhysicalIcpPlannerToolsCapturePoint";

export function initializePhysicalIcpPlannerSegments(
  input: AutoMovieCorePhysicalIcpPlannerSegments.IInitializeInput,
): AutoMovieCorePhysicalIcpPlannerSegments.ISegments {
  const total: number = input.onInitial + input.onFinal;
  const alpha: number = 0.5;
  let start: number = Math.max(
    input.onInitial - alpha * input.maximumSplineDuration,
    0.0,
  );
  let end: number =
    input.onInitial + (1.0 - alpha) * input.maximumSplineDuration;
  if (input.minimumTimeOnFinal <= 1.0e-5) end = Math.min(end, total);
  else {
    const minimum: number = Math.min(
      input.minimumTimeOnFinal,
      input.onFinal - alpha * PHYSICAL_ICP_PLANNER_SEGMENTS_MINIMUM_SPLINE_DURATION,
    );
    end = Math.min(end, total - minimum);
    if (end > total - minimum) {
      end = total - minimum;
      start = Math.min(input.onInitial - (end - input.onInitial), 0.0);
    }
  }
  const world: AutoMovieCorePhysicalIcpPlannerSegments.ICopies<AutoMovieCorePhysicalIcpPlannerTools.IFloor, AutoMovieCorePhysicalIcpPlannerTools.IState> = {
    initialIcp: { ...input.initialIcp },
    initialCmp: { ...input.initialCmp },
    finalCmp: { ...input.finalCmp },
    start: preparePhysicalIcpPlannerToolsCapturePoint(
      input.omega,
      input.initialIcp,
      input.initialCmp,
    )(start),
    end: preparePhysicalIcpPlannerToolsCapturePoint(
      input.omega,
      input.finalCorner,
      input.finalCmp,
    )(end - input.onInitial),
  };
  const attach: (
    state: AutoMovieCorePhysicalIcpPlannerTools.IState,
  ) => AutoMovieCorePhysicalIcpPlannerTools.IAttached =
    preparePhysicalIcpPlannerToolsAttach(input.sole);
  function point(
    p: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  ): AutoMovieCorePhysicalPlanarPolygon.IPoint {
    return attach({ position: p, velocity: { x: 0, z: 0 } }).position;
  }
  return {
    omega: input.omega,
    total,
    startOfSpline: start,
    endOfSpline: end,
    sole: {
      initialIcp: point(world.initialIcp),
      initialCmp: point(world.initialCmp),
      finalCmp: point(world.finalCmp),
      start: attach(world.start),
      end: attach(world.end),
    },
    world,
  };
}
