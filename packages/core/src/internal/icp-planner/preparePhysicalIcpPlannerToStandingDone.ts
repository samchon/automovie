import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/solver/AutoMovieCorePhysicalIcpPlanner";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "./PHYSICAL_ICP_PLANNER_DEFAULTS";

export function preparePhysicalIcpPlannerToStandingDone(
  parameters?: Partial<AutoMovieCorePhysicalIcpPlanner.IParameters>,
): (input: AutoMovieCorePhysicalIcpPlanner.IToStandingDoneInput) => boolean {
  const { maxErrorToStanding }: AutoMovieCorePhysicalIcpPlanner.IParameters = {
    ...PHYSICAL_ICP_PLANNER_DEFAULTS,
    ...parameters,
  };
  return (
    input: AutoMovieCorePhysicalIcpPlanner.IToStandingDoneInput,
  ): boolean => {
    if (!input.output.done) return false;
    return (
      Math.hypot(
        input.capture.x - input.output.position.x,
        input.capture.z - input.output.position.z,
      ) < maxErrorToStanding
    );
  };
}
