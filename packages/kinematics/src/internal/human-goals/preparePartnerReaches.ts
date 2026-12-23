import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanMeeting as Meeting,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { IPartnerHold } from "./IPartnerHold";
import type { MeetingFrames } from "./MeetingFrames";
import { prepareReach } from "./prepareReach";
import { readPartnerHold } from "./readPartnerHold";

/**
 * Lay the hands of a link on the partner's body, each for its own span.
 *
 * The partner's body carries the touch and does not answer it. A hand with
 * several touches goes from one to the next where the time between them is too
 * short to go back. A hand turns freely about the touched surface's normal while
 * it closes, unless the touch says what may turn.
 *
 * @param played Touches that another law plays.
 * @reference `IAutoMovieMotionHumanMeeting.ILinkHold`
 */
export function preparePartnerReaches(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  link: Pick<Meeting.ILink<string>, "partner" | "holds" | "start" | "end">,
  played: ReadonlySet<Meeting.ILinkHold<string>>,
): IAutoMovieResult<preparePartnerReaches.IPrepared, IAutoMovieCompilerFinding, null> {
  const { partner } = link;
  const rig = context.rigs.get(row.performer);
  const hands = new Map<AutoMovieHumanSide, IPartnerHold[][]>();
  const reads: IPartnerHold[] = [];
  for (const hold of link.holds) {
    if (played.has(hold)) continue;
    const { effector, kind, on, at } = hold;
    if (effector.type !== "hand" || (on.entity !== undefined && on.entity !== partner))
      return motionFailure("motion.link", "service", kind, "a hand bearing on its partner",
        "The hold requires a different chain or a grip solution.", [row.action, partner]);
    // @todo A touch that one body takes to a declared place moves the other body
    //   with it: a common solve of two bodies joined by a touch.
    if (at) return motionFailure("motion.link", "service", on.site, "a place that both hands of a joined pair declare",
      "The touched body has no motion of its own to the place.", [row.action, "holds", on.site, "at"]);
    const read = readPartnerHold(row, link, hold, effector.side);
    if (!read.success) return read;
    reads.push(read.value);
  }
  for (const read of reads.sort((a, b) => a.arrival - b.arrival)) {
    const chains: IPartnerHold[][] = hands.get(read.side) ?? [];
    const last: IPartnerHold | undefined = chains.at(-1)?.at(-1);
    if (last && read.begin < endOf(last).time) chains.at(-1)!.push(read);
    else chains.push([read]);
    hands.set(read.side, chains);
  }

  const arms: IGoalTrack[] = [];
  const contacts: Reader.IContact[] = [];
  for (const [side, chains] of hands) for (const chain of chains) {
    const first: IPartnerHold = chain[0]!;
    // A rig without a human's joint ranges is laid on without a way there.
    const start: string | undefined = rig?.human ? first.names.begin : first.names.arrival;
    const track = prepareReach(context, meetings, row, {
      side,
      ...(start !== undefined ? { start } : {}),
      back: endOf(chain.at(-1)!).name,
      stages: chain.map(({ hold: { effector, on, kind, freedom }, names }) => ({
        type: "goal" as const, start: names.arrival, end: names.departure, touch: true as const,
        goal: {
          effector: kind === "grip" || effector.type !== "hand" ? { type: "hand" as const, side, surface: "palm" as const } : effector,
          target: { ...on, entity: partner },
          align: "contact" as const,
          track: "live" as const,
          freedom: freedom ?? { type: "sphere" as const, normal: { x: 0, y: 1, z: 0 } },
        },
      })),
    });
    if (!track.success) return track;
    if (track.value.start > track.value.end) continue;
    arms.push(track.value);
    for (const { hold: { kind, on }, arrival, departure } of chain) {
      const bone = context.rigs.get(partner)?.sites.get(on.site)?.bone;
      const end: number = Math.min(departure, row.interval.end);
      if (kind === "grip" && bone && arrival < end) contacts.push({
        performer: row.performer, action: row.action, part: `${side}Hand`, start: arrival, end, kind, counterpart: partner,
        support: { kind: "person", subject: partner, type: "bone", bone },
      });
    }
  }
  return { success: true, value: { arms, contacts } };
}

/** Companion types of {@link preparePartnerReaches}. */
export namespace preparePartnerReaches {
  export interface IPrepared {
    readonly arms: readonly IGoalTrack[];
    readonly contacts: readonly Reader.IContact[];
  }
}

/** When the hand is its own again: a touch that opens with its link leaves the hand to what follows the link. */
function endOf({ hold, names, departure, end }: IPartnerHold): { readonly name: string | undefined; readonly time: number } {
  return hold.end === undefined ? { name: names.departure, time: departure } : { name: names.end, time: end };
}
