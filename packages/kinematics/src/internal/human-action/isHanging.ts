import type { IHumanAction } from "./IHumanAction";

/** An unchanged pair of grips continues a hanging entry without a new reach. */
export function isHanging(part: IHumanAction.Part): boolean {
  return part.type === "support" && !part.props.stances && !part.props.keys?.length &&
    part.props.contacts.length === 2 &&
    part.props.contacts.every((c) => c.kind === "grip" && c.effector.type === "hand");
}
