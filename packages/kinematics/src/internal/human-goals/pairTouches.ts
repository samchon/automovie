import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieMotionHumanMeeting as Meeting,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "./IGoalContext";
import type { IPartnerHold } from "./IPartnerHold";
import type { ITouchPair } from "./ITouchPair";
import { handSite } from "./handSite";
import { readPartnerHold } from "./readPartnerHold";

/**
 * Find the hands that touches join.
 *
 * Two touches that name each other's hands are one contact, told from both
 * sides. A touch that takes a hand of the partner to a declared place joins that
 * hand too, though the partner says nothing of it.
 *
 * @param consumed Links that another law plays.
 * @reference `IAutoMovieMotionHumanMeeting.ILinkHold.at`
 */
export function pairTouches(
  { rigs }: Pick<IGoalContext, "rigs">,
  actions: readonly IHumanAction[],
  consumed: ReadonlySet<IHumanAction.Part>,
): ITouchPair[] {
  const sides: ITouchPair.ISide[] = [];
  for (const { row, parts } of actions) for (const part of parts) {
    if (
      part.type !== "meetingLink" ||
      part.props.role !== "lead" ||
      consumed.has(part)
    )
      continue;
    for (const hold of part.props.holds) {
      if (hold.effector.type !== "hand") continue;
      const bound = readPartnerHold(row, part.props, hold, hold.effector.side);
      if (bound.success)
        sides.push({ hold: bound.value, parts, surface: surfaceOf(bound.value), declared: true });
    }
  }

  /** The bone that a touch lies on, undefined for a place that slides or belongs to someone else. */
  function under({ partner, hold: { on } }: IPartnerHold): Bone | undefined {
    return on.along || (on.entity !== undefined && on.entity !== partner)
      ? undefined
      : rigs.get(partner)?.sites.get(on.site)?.bone;
  }
  /** Whether a touch lies on the hand of the partner's touching surface. */
  function lies({ hold }: ITouchPair.ISide, other: ITouchPair.ISide): boolean {
    const bone: Bone | undefined = under(hold);
    return bone === `${other.hold.side}Hand` &&
      bone === rigs.get(hold.partner)?.sites.get(other.surface)?.bone;
  }

  const pairs: ITouchPair[] = [];
  const taken = new Set<Meeting.ILinkHold<string>>();
  for (const lead of sides) {
    const { hold } = lead;
    if (taken.has(hold.hold)) continue;
    const mate: ITouchPair.ISide | undefined = sides.find((other) => !taken.has(other.hold.hold) &&
      other.hold.partner === hold.row.performer && hold.partner === other.hold.row.performer &&
      lies(lead, other) && lies(other, lead) &&
      Math.max(hold.arrival, other.hold.arrival) < Math.min(hold.departure, other.hold.departure));
    if (!mate) continue;
    taken.add(hold.hold).add(mate.hold.hold);
    pairs.push(
      hold.row.performer < hold.partner
        ? { lead, follow: mate }
        : { lead: mate, follow: lead },
    );
  }
  for (const lead of sides) {
    const { hold } = lead;
    if (!hold.hold.at || taken.has(hold.hold)) continue;
    const bone: Bone | undefined = under(hold);
    if (bone !== "leftHand" && bone !== "rightHand") continue;
    const side = bone === "leftHand" ? "left" as const : "right" as const;
    const { row, partner } = hold;
    const own: IHumanAction | undefined = actions.find(({ row: other }) => other.performer === partner &&
      other.interval.start <= hold.arrival && hold.arrival < other.interval.end);
    pairs.push({ lead, follow: {
      hold: { ...hold, side, partner: row.performer,
        // The hand that is taken along keeps the clock of the one that takes it.
        row: { ...row, performer: partner, action: own?.row.action ?? row.action },
        hold: { kind: hold.hold.kind, effector: { type: "hand", side }, on: { type: "site", site: lead.surface } } },
      parts: own?.parts ?? [], surface: hold.hold.on.site, declared: false,
    } });
  }
  return pairs;
}

/** The surface that a hand touches with. Fingers close with the palm on what they hold. */
function surfaceOf({ hold: { effector, kind }, side }: IPartnerHold): string {
  return handSite(
    side,
    effector.type === "hand" && kind === "bear" ? effector.surface : undefined,
  );
}
