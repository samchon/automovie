import type {
  IAutoMovieMotionHumanEffector as Effector,
  IAutoMovieMotionHumanEffectorHeld as Held,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/** A circular trace follows the shaft of its declared tool unless the
 * reach already specifies another working axis. Bind both ends of the
 * setup/stroke pair so pickup and playback see the same material frame. */
export function bindToolAxis(
  parts: readonly IHumanAction.Part[],
): readonly IHumanAction.Part[] {
  const tools = new Map<string, Extract<IHumanAction.Part, { type: "custodyTool" }>["props"]>();
  for (const part of parts) {
    if (
      part.type === "custodyTool" &&
      part.props.from &&
      !tools.has(part.props.prop)
    )
      tools.set(part.props.prop, part.props);
  }
  if (!tools.size) return parts;
  return parts.map((part) => {
    if (part.type !== "reachArm") return part;
    const [first, second, ...rest] = part.props.stages;
    if (first?.type !== "goal" || second?.type !== "stroke" || second.stroke.type !== "trace" ||
        second.stroke.path.type !== "circle") return part;
    const held = first.goal.effector;
    if (held.type !== "held" || held.axis) return part;
    const tool = tools.get(held.prop);
    if (!tool?.from || held.site !== tool.tip ||
        !sameHeldEffector(held, second.stroke.effector) ||
        (second.effector && !sameHeldEffector(held, second.effector))) return part;
    const effector = { ...held, axis: { from: tool.from, to: tool.tip, ...(tool.edge ? { edge: tool.edge } : {}) } };
    return { ...part, props: { ...part.props, stages: [
      { ...first, goal: { ...first.goal, effector, align: first.goal.align ?? "frame" } },
      { ...second, ...(second.effector ? { effector } : {}), stroke: { ...second.stroke, effector } },
      ...rest,
    ] } };
  });
}

function sameHeldEffector(a: Held, b: Effector | undefined): boolean {
  if (!b || b.type !== "held") return false;
  if (a.prop !== b.prop || a.site !== b.site || a.along !== b.along)
    return false;
  if (a.axis === b.axis) return true;
  if (!a.axis || !b.axis) return false;
  return a.axis.from === b.axis.from &&
    a.axis.to === b.axis.to &&
    a.axis.edge === b.axis.edge;
}
