import type { IHumanAction } from "../human-action/IHumanAction";
import { sameStructure } from "./sameStructure";

/**
 * Find the other sides of what an action does together with a partner: the same
 * meeting in the hands of another role, or a link or a carry that names this
 * performer.
 */
export function joinedActions(
  action: IHumanAction,
  actions: readonly IHumanAction[],
): IHumanAction[] {
  const { row } = action;
  const own = meetings(action);
  const partners = links(action);
  if (!own.length && !partners.length) return [];
  return actions.filter((other) => other.row.performer !== row.performer &&
    other.row.interval.start < row.interval.end && row.interval.start < other.row.interval.end &&
    ((partners.includes(other.row.performer) && links(other).includes(row.performer)) ||
      meetings(other).some((theirs) => own.some((mine) => mine.kind === theirs.kind && sameStructure(mine.roles, theirs.roles)))));
}

function links({ parts }: IHumanAction): string[] {
  return parts.flatMap((part) =>
    part.type === "meetingLink"
      ? [part.props.partner]
      : part.type === "bearPerson"
        ? [
            part.props.role === "borne"
              ? part.props.partners.bearer
              : part.props.partners.borne,
          ]
        : [],
  );
}

function meetings({ parts }: IHumanAction) {
  return parts.flatMap((part) => {
    if (part.type !== "reachArm") return [];
    const { stages, brace } = part.props;
    return [...stages.flatMap((stage) => stage.type === "goal" ? [stage.goal.target] : []), ...brace ? [brace.goal.target] : []]
      .map((target) => target.type === "turn" ? target.of : target)
      .flatMap((target) => target.type === "meeting" ? [target.meeting] : []);
  });
}
