import type { IHumanAction } from "./IHumanAction";

/**
 * Path of the first declared field of a part that no law plays yet, or
 * undefined. Left out in silence it would read as played. An entry goes with
 * the law that reads its field.
 */
export function unplayedField(part: IHumanAction.Part): readonly (string | number)[] | undefined {
  if (part.type === "lieDown") {
    for (const [index, stage] of part.props.route.entries()) {
      const field = stage.touches ? "touches" : stage.posture === "kneel" && stage.lead ? "lead"
        : stage.posture === "sitSide" && stage.legs === "right" ? "legs" : undefined;
      if (field) return ["route", index, field];
    }
  } else if (part.type === "support") {
    for (const [index, contact] of part.props.contacts?.entries() ?? [])
      for (const field of ["apex", "heading", "travel"] as const)
        if (contact[field] !== undefined) return ["contacts", index, field];
    for (const [index, key] of part.props.keys?.entries() ?? [])
      if (key.balance) return ["keys", index, "balance"];
  } else if (part.type === "trunkTurn") {
    if (part.props.feet === "pivot") return ["feet"];
  } else if (part.type === "strike") {
    if (part.props.support) return ["support"];
  } else if (part.type === "meetingLink") {
    for (const [index, hold] of part.props.holds.entries())
      for (const field of ["start", "end", "at", "freedom"] as const)
        if (hold[field] !== undefined) return ["holds", index, field];
  } else if (part.type === "handClose") {
    if (part.props.fingers) return ["fingers"];
  } else if (part.type === "travel") {
    if (part.props.between) return ["between"];
    for (const field of ["list", "landing", "toeOut", "drift", "scatter"] as const)
      if (part.props.gait?.[field] !== undefined) return ["gait", field];
    for (const field of ["flexion", "abduction"] as const)
      if (part.props.gait?.arms?.[field] !== undefined) return ["gait", "arms", field];
  }
  return undefined;
}
