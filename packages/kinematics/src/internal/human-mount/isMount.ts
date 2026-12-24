import type { IHumanAction } from "../human-action/IHumanAction";

export function isMount(
  action: IHumanAction,
  part: IHumanAction.Part,
): boolean {
  if (part.type !== "support" || !part.props.contacts) return false;
  const { contacts } = part.props;
  return contacts.some(({ effector }) => effector.type === "pelvis") &&
    (contacts.some(({ effector }) => effector.type === "region" &&
      (effector.region === "thighInnerLeft" || effector.region === "thighInnerRight")) ||
      (action.row.entryBase === "seated" && part.props.balance === "free" &&
        (["left", "right"] as const).every((side) => contacts.some((
          { effector, target, start },
        ) =>
          effector.type === "foot" && effector.side === side && start !== undefined &&
          target && "type" in target && target.type === "site"))));
}
