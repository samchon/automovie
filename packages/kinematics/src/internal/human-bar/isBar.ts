import type { IHumanAction } from "../human-action/IHumanAction";

export function isBar(_action: IHumanAction, part: IHumanAction.Part): boolean {
  return part.type === "support" && !part.props.stances &&
    (!!part.props.keys?.length ||
      part.props.contacts.some((c) => c.effector.type === "foot")) &&
    part.props.contacts.filter((c) => c.kind === "grip" && c.effector.type === "hand").length === 2;
}
