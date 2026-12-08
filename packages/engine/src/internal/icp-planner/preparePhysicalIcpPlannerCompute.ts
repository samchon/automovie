import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerSingle } from "./preparePhysicalIcpPlannerSingle";
import { preparePhysicalIcpPlannerTransfer } from "./preparePhysicalIcpPlannerTransfer";

export function preparePhysicalIcpPlannerCompute(
  plan: AutoMovieEnginePhysicalIcpPlanner.IPlan,
): (t: number, soles: AutoMovieEnginePhysicalIcpPlanner.ISoles) => AutoMovieEnginePhysicalIcpPlanner.IOutput {
  const { duration, decay }: AutoMovieEnginePhysicalIcpPlanner.IPlan = plan;
  const read: (
    t: number,
    soles: AutoMovieEnginePhysicalIcpPlanner.ISoles,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IState =
    plan.kind === "single"
      ? preparePhysicalIcpPlannerSingle(plan)
      : preparePhysicalIcpPlannerTransfer(plan);
  return (t: number, soles: AutoMovieEnginePhysicalIcpPlanner.ISoles): AutoMovieEnginePhysicalIcpPlanner.IOutput => {
    const output: AutoMovieEnginePhysicalIcpPlannerTools.IState = read(
      t,
      soles,
    );
    const remaining: number = duration - t;

    // The rate's linear decay once done (l.287-306).
    let velocity: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = output.velocity;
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
