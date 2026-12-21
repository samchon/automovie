import type { IHumanAction } from "../human-action/IHumanAction";

/** A circular trace follows the shaft of its declared tool unless the
 * reach already specifies another working axis. Bind both ends of the
 * setup/stroke pair so pickup and playback see the same material frame. */
export function bindToolAxis(parts: readonly IHumanAction.Part[]): readonly IHumanAction.Part[] {
  const tool = parts.find((part) => part.type === "custodyTool");
  if (!tool?.props.from) return parts;
  const { prop, from, tip, edge } = tool.props;
  return parts.map((part) => {
    if (part.type !== "reachArm") return part;
    const [first, second, ...rest] = part.props.stages;
    if (first?.type !== "goal" || second?.type !== "stroke" || second.stroke.type !== "trace" ||
        second.stroke.path.type !== "circle") return part;
    const held = first.goal.effector;
    if (held.type !== "held" || held.prop !== prop || held.site !== tip || held.axis ||
        JSON.stringify(held) !== JSON.stringify(second.stroke.effector) ||
        (second.effector && JSON.stringify(held) !== JSON.stringify(second.effector))) return part;
    const effector = { ...held, axis: { from, to: tip, ...(edge ? { edge } : {}) } };
    return { ...part, props: { ...part.props, stages: [
      { ...first, goal: { ...first.goal, effector, align: first.goal.align ?? "frame" } },
      { ...second, ...(second.effector ? { effector } : {}), stroke: { ...second.stroke, effector } },
      ...rest,
    ] } };
  });
}
