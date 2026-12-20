import type { IHumanAction } from "../human-action/IHumanAction";

export function isMount(
  action: IHumanAction,
  part: IHumanAction.Part,
): part is Extract<IHumanAction.Part, { type: "support" }> {
  if (part.type !== "support" || !part.props.contacts) return false;
  const { contacts } = part.props;
  return contacts.some(({ effector }) => effector.type === "pelvis") &&
    (contacts.some(({ effector }) => effector.type === "region" &&
      (effector.region === "thighInnerLeft" || effector.region === "thighInnerRight")) ||
      (action.row.entryBase === "seated" && contacts.some(({ effector, target }) =>
        effector.type === "foot" && target && "type" in target && target.type === "site") &&
        contacts.filter(({ effector }) => effector.type === "foot").length === 4));
}
