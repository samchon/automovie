import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceTiming } from "../performance/IPerformanceTiming";

/** Resolve named supports before building any rider or vehicle rig. */
export function checkCarrier(
  timing: IPerformanceTiming,
  props: ReadonlySet<string>,
  actors: ReadonlySet<string>,
  action: IHumanAction,
  part: IHumanAction.Part,
) {
  if (
    part.type !== "ride" &&
    part.type !== "glide" &&
    part.type !== "stand" &&
    part.type !== "board"
  )
    return;
  function absent(entity: string | undefined): entity is string {
    return entity !== undefined && !props.has(entity) && !actors.has(entity);
  }
  function missing(entity: string, ...fields: string[]) {
    const index = action.parts.indexOf(part);
    const actor = timing.performers.indexOf(action.row.performer);
    const call = timing.calls.find(
      (item) => item.index === actor && item.action === action.row.action,
    );
    return motionFailure(
      "motion." + part.type,
      "reference",
      entity,
      "a staged support",
      "The support names neither a performer nor a prop.",
      [
        "performers",
        actor,
        "actions",
        call?.ordinal ?? action.row.action,
        "parts",
        index,
        "props",
        ...fields,
        ...(part.type === "stand" ? [] : ["entity"]),
      ],
    );
  }
  if (part.type === "stand")
    return absent(part.props.on) ? missing(part.props.on, "on") : undefined;
  if (part.type === "board") {
    for (const side of ["left", "right"] as const) {
      const target = part.props.onto[side];
      if (
        (target.type === "site" ||
        target.type === "root") &&
        absent(target.entity)
      )
        return missing(target.entity, "onto", side);
    }
    return;
  }
  if (part.type === "ride" && absent(part.props.site.entity))
    return missing(part.props.site.entity, "site");
  const support = part.type === "ride" ? part.props : part.props.on;
  if (!("feet" in support) || !support.feet) return;
  for (const side of ["left", "right"] as const) {
    const id = support.feet[side].entity;
    if (absent(id))
      return part.type === "ride" ? missing(id, "feet", side) : missing(id, "on", "feet", side);
  }
}
