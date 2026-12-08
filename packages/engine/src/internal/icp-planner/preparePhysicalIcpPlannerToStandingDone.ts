import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "./PHYSICAL_ICP_PLANNER_DEFAULTS";

export function preparePhysicalIcpPlannerToStandingDone(
  parameters?: Partial<AutoMovieEnginePhysicalIcpPlanner.IParameters>,
): (input: AutoMovieEnginePhysicalIcpPlanner.IToStandingDoneInput) => boolean {
  const { maxErrorToStanding }: AutoMovieEnginePhysicalIcpPlanner.IParameters = {
    ...PHYSICAL_ICP_PLANNER_DEFAULTS,
    ...parameters,
  };
  return (input: AutoMovieEnginePhysicalIcpPlanner.IToStandingDoneInput): boolean => {
    if (!input.output.done) return false;
    return (
      Math.hypot(
        input.capture.x - input.output.position.x,
        input.capture.z - input.output.position.z,
      ) < maxErrorToStanding
    );
  };
}
