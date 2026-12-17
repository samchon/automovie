import type { IGraspDemand } from "./IGraspDemand";

/** Read every scalar used by the goal and both held-point judgements. */
export function graspDemandInputs(demand: IGraspDemand): unknown[] {
  const { tool, back, bound, least, attitude, frame } = demand;
  const { tip, axis } = tool;
  const { point, rotation } = frame;
  return [
    point.x,
    point.y,
    point.z,
    rotation.x,
    rotation.y,
    rotation.z,
    rotation.w,
    back,
    bound,
    least,
    attitude,
    tool.side,
    tool.prop,
    tool.length,
    tip.x,
    tip.y,
    tip.z,
    axis.x,
    axis.y,
    axis.z,
  ];
}
