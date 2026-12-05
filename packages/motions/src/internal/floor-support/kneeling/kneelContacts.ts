import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";
import type { IKneelKey } from "./IKneelKey";
import { isKneelFootStill } from "./isKneelFootStill";
import { kneelFootArrival } from "./kneelFootArrival";
import { kneelFootDeparture } from "./kneelFootDeparture";
import { contact as humanSupportFrameContact } from "../../carrier-support/human-support-frame/contact";

/**
 * A kneel's contact windows: each foot plants while it keeps its floor point
 * between two keys, from when its toes strike as it lands heel up, and until it
 * lifts off its toe pads as it leaves heel up (`prepareKneelFoot.arrival` and
 * `departure`), and each knee bears on the floor (a `bear` window on its lower
 * leg, at the knee region `HumanContactWindow.REGIONS` gives it) from the key
 * it comes down in until a phase lifts it: the first knee from the third key,
 * the second knee from the fourth. Both lie on the floor the entry's feet stand
 * on, so a kneel on a deck bears on the deck.
 * Parameter context: The action's context, read for the feet's supports.
 * Parameter keys: The solved key states.
 * Parameter phases: The ordered phases indexing those keys, each named on the
 * clock.
 * Parameter clock: The kneel's clock.
 * Parameter k: The knee that goes down first.
 * Returns: The windows, as shares of the clock's duration.
 */
export function kneelContacts(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
  keys: readonly IKneelKey[],
  phases: readonly IKneelContactsSpanPhase[],
  clock: IAutoMovieMotionClock,
  k: AutoMovieHumanSide,
): IAutoMovieMotionHumanContactWindow[] {
  // The windows of one part, found by a walk along the phases.
  function span(
    part: IAutoMovieMotionHumanContactWindow["part"],
    kind: IAutoMovieMotionHumanContactWindow["kind"],
    support: IAutoMovieMotionHumanContactWindow.ISupport,
    bears: (phase: IKneelContactsPhase4) => boolean,
    lands?: (phase: IKneelContactsPhase4) => number,
    leaves?: (phase: IKneelContactsPhase4) => number,
  ): IAutoMovieMotionHumanContactWindow[] {
    const contacts: IAutoMovieMotionHumanContactWindow[] = [];
    let open: number | undefined;
    phases.forEach((phase: IKneelContactsSpanPhase, i: number): void => {
      const on: boolean = bears(phase);
      const t: number = clock.time(phase.name) / clock.end;
      const next: number =
        i + 1 < phases.length
          ? clock.time(phases[i + 1]!.name) / clock.end
          : 1;
      if (on && open === undefined) open = t;
      // A foot that leaves on its toe pads bears until it lifts.
      if (!on && open !== undefined) {
        contacts.push({
          part,
          kind,
          start: open,
          end: t + (leaves?.(phase) ?? 0) * (next - t),
          support,
        });
        open = undefined;
      }
      // A foot that strikes its toes before its phase ends bears from then.
      const strike: number = lands?.(phase) ?? 1;
      if (!on && strike < 1) open = t + strike * (next - t);
    });
    if (open !== undefined)
      contacts.push({ part, kind, start: open, end: 1, support });
    return contacts;
  }
  return (["left", "right"] as const).flatMap(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow[] => {
    const floor: IAutoMovieMotionHumanContactWindow.ISupport =
      humanSupportFrameContact(context, `${side}Foot`);
    const feet: IAutoMovieMotionHumanContactWindow[] = span(
      `${side}Foot`,
      "plant",
      floor,
      (phase: IKneelContactsPhase4): boolean =>
        isKneelFootStill(
          keys[phase.from]!.feet[side],
          keys[phase.to]!.feet[side],
        ),
      (phase: IKneelContactsPhase4): number =>
        kneelFootArrival(
          keys[phase.from]!.feet[side],
          keys[phase.to]!.feet[side],
        ),
      (phase: IKneelContactsPhase4): number =>
        kneelFootDeparture(
          keys[phase.from]!.feet[side],
          keys[phase.to]!.feet[side],
        ),
    );
    const down: number = side === k ? 2 : 3;
    return [
      ...feet,
      ...span(
        `${side}LowerLeg`,
        "bear",
        floor,
        (phase: IKneelContactsPhase4): boolean =>
          Math.min(phase.from, phase.to) >= down,
      ),
    ];
    },
  );
}

/**
 * The record of `IKneelContactsPhase4`'s site.
 */
type IKneelContactsPhase4 = { from: number; to: number };

/**
 * The record of `IKneelContactsSpanPhase`'s site.
 */
type IKneelContactsSpanPhase = { name: string; from: number; to: number };
