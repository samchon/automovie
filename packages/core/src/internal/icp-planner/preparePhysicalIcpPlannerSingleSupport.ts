import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/solver/AutoMovieCorePhysicalIcpPlanner";
import type { AutoMovieCorePhysicalIcpPlannerCmps } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerCmps";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "./PHYSICAL_ICP_PLANNER_DEFAULTS";
import { centroidPhysicalIcpPlannerCmps } from "./centroidPhysicalIcpPlannerCmps";
import { cornerPhysicalIcpPlannerToolsPoints } from "./cornerPhysicalIcpPlannerToolsPoints";
import { initializePhysicalIcpPlannerSegments } from "./initializePhysicalIcpPlannerSegments";
import { preparePhysicalIcpPlannerCmpsBetween } from "./preparePhysicalIcpPlannerCmpsBetween";
import { preparePhysicalIcpPlannerCmpsStep } from "./preparePhysicalIcpPlannerCmpsStep";
import { preparePhysicalIcpPlannerToolsCapturePoint } from "./preparePhysicalIcpPlannerToolsCapturePoint";

export function preparePhysicalIcpPlannerSingleSupport(
  input: Omit<AutoMovieCorePhysicalIcpPlanner.ISingleSupportInput, "footstep">,
): (
  footstep: AutoMovieCorePhysicalIcpPlannerCmps.IFoot,
  swing?: number,
) => AutoMovieCorePhysicalIcpPlanner.ISinglePlan {
  const p: AutoMovieCorePhysicalIcpPlanner.IParameters = {
    ...PHYSICAL_ICP_PLANNER_DEFAULTS,
    ...input.parameters,
  };
  const { entry, exit: exitTo } =
    preparePhysicalIcpPlannerCmpsStep(input.support, p);
  const between = preparePhysicalIcpPlannerCmpsBetween(input.support, p);
  return (
    footstep,
    swing = p.swing,
  ): AutoMovieCorePhysicalIcpPlanner.ISinglePlan => {
    const exit = exitTo(centroidPhysicalIcpPlannerCmps(footstep));
    const final = between(footstep);

    // One step with three steps considered: no swing after it, the final
    // transfer after it, and the final pivot repeated (l.489-495).
    const corners = cornerPhysicalIcpPlannerToolsPoints({
      entries: [entry, final, final],
      exits: [exit, final, final],
      swings: [swing, undefined, undefined],
      swingSplits: [p.swingSplit, 0, 0],
      transfers: [p.transfer, p.finalTransfer, 0, 0],
      transferSplits: [p.transferSplit, p.transferSplit, 0, 0],
      count: 2,
      omega: input.omega,
    });
    const initialIcp: AutoMovieCorePhysicalIcpPlannerTools.IFloor = preparePhysicalIcpPlannerToolsCapturePoint(
      input.omega,
      corners.entries[0]!,
      entry,
    )(p.transfer * (1.0 - p.transferSplit)).position;
    return {
      kind: "single",
      side: input.support.side,
      duration: swing,
      decay: p.velocityDecay,
      segments: initializePhysicalIcpPlannerSegments({
        omega: input.omega,
        onInitial: swing * p.swingSplit,
        onFinal: swing * (1.0 - p.swingSplit),
        maximumSplineDuration: p.maximumSplineDuration,
        minimumTimeOnFinal: p.minimumTimeOnExit,
        initialIcp,
        finalCorner: corners.exits[0]!,
        initialCmp: entry,
        finalCmp: exit,
        sole: input.support.frame,
      }),
    };
  };
}
