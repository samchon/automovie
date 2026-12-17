import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/solver/AutoMovieCorePhysicalIcpPlanner";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerSingle } from "./preparePhysicalIcpPlannerSingle";
import { preparePhysicalIcpPlannerTransfer } from "./preparePhysicalIcpPlannerTransfer";

export function preparePhysicalIcpPlannerCompute(
  plan: AutoMovieCorePhysicalIcpPlanner.IPlan,
): (
  t: number,
  soles: AutoMovieCorePhysicalIcpPlanner.ISoles,
) => AutoMovieCorePhysicalIcpPlanner.IOutput {
  const { duration, decay }: AutoMovieCorePhysicalIcpPlanner.IPlan = plan;
  const read: (
    t: number,
    soles: AutoMovieCorePhysicalIcpPlanner.ISoles,
  ) => AutoMovieCorePhysicalIcpPlannerTools.IState =
    plan.kind === "single"
      ? preparePhysicalIcpPlannerSingle(plan)
      : preparePhysicalIcpPlannerTransfer(plan);
  return (
    t: number,
    soles: AutoMovieCorePhysicalIcpPlanner.ISoles,
  ): AutoMovieCorePhysicalIcpPlanner.IOutput => {
    const output: AutoMovieCorePhysicalIcpPlannerTools.IState = read(t, soles);
    const remaining: number = duration - t;

    // The rate's linear decay once done (l.287-306).
    let velocity: AutoMovieCorePhysicalIcpPlannerTools.IFloor = output.velocity;
    if (decay !== undefined && -remaining > 0.0) {
      const factor: number = Math.min(
        Math.max(1.0 - -remaining / decay, 0.0),
        1.0,
      );
      velocity = { x: velocity.x * factor, z: velocity.z * factor };
    }
    return {
      position: output.position,
      velocity,
      done: remaining <= 0.0,
    };
  };
}
