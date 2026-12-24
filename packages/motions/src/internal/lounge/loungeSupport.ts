import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartSupport,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { ILounge } from "./ILounge";

type Instant = "start" | "lounging" | "leaving" | "end";
type Contact = IAutoMovieMotionHumanBase.ISupportContact<Instant>;
type Key = IAutoMovieMotionHumanBase.ISupportKey<Instant>;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Bear a body on what it settles against besides its feet and its seat.
 *
 * A pelvis on a seat stays where it was entered. A foot that is drawn up leaves the
 * floor for its place and comes back to it when the body does.
 *
 * @param props The posture and its supports.
 * @param returns Whether the body goes back to its entered posture from `leaving` on.
 * @returns The support from `start` to `end`.
 */
export function loungeSupport(
  props: ILounge.IBearing,
  returns: boolean,
): IAutoMovieMotionHumanPartSupport<Instant> {
  const { base, posture, against = [], feet = {}, wraps = [] } = props;
  const until: { end?: Instant } = returns ? { end: "leaving" } : {};
  const contacts: Contact[] = base === "seated"
    ? [{ effector: { type: "pelvis" } }]
    : [];
  for (const side of SIDES) {
    const drawn = feet[side];
    const effector: Contact["effector"] = { type: "foot", side };
    if (drawn === undefined) {
      contacts.push({ effector });
      continue;
    }
    contacts.push({
      effector,
      target: drawn.on,
      lift: drawn.lift,
      start: "lounging",
      ...until,
    });
    if (returns) contacts.push({ effector, lift: drawn.lift, start: "end" });
  }
  for (const { effector, on } of against)
    contacts.push({ effector, target: on, start: "lounging", ...until });
  const keys: Key[] = [
    { time: "start", posture: "entered", stop: true },
    { time: "lounging", posture, stop: true },
    { time: returns ? "leaving" : "end", posture, stop: true },
    ...(returns ? [{ time: "end", posture: "entered", stop: true } as const] : []),
  ];
  return AutoMovieMotionHumanBase.support<Instant>({
    contacts, keys, balance: "static", ends: base,
    ...(wraps.length === 0 ? {} : {
      selfContacts: wraps.map(({ side, surface = "palm", on }) => ({
        effector: { type: "hand", side, surface }, on, start: "lounging", end: until.end ?? "end",
      })),
    }),
  });
}
