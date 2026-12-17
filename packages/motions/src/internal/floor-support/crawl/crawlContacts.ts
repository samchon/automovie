import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { ICrawlSwing } from "./ICrawlSwing";
import type { IPreparedCrawlContacts } from "./IPreparedCrawlContacts";

/**
 * Build the crawl's contact windows from what its plan prepared.
 * Parameter prepared: What the plan prepared.
 * Returns: The windows, hands and feet first, then the knees.
 */
export function crawlContacts(
  prepared: IPreparedCrawlContacts,
): IAutoMovieMotionHumanContactWindow[] {
  const {
    handsDown,
    swings,
    duration,
    kneesDown,
    bear,
    support,
  }: IPreparedCrawlContacts = prepared;
  // The hands bear from landing. Each foot keeps its standing contact
  // through the descent, then bears while its knee is in stance, in both
  // the kneeling and the bear crawl: rolling onto the toes does not unload
  // it, and the roll turns about the toes' tip (`crawlFeet.prepareRoll`).
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];
  const bearing: (readonly [
    IAutoMovieMotionHumanContactWindow["part"],
    readonly ICrawlSwing[],
    AutoMovieHumanSide,
  ])[] = [
    ["leftHand", swings.leftHand, "left"],
    ["rightHand", swings.rightHand, "right"],
    ["leftFoot", swings.leftKnee, "left"],
    ["rightFoot", swings.rightKnee, "right"],
  ];
  for (const [part, limb, side] of bearing) {
    for (let k: number = 0; k <= limb.length; k++) {
      const start: number =
        k === 0 ? (part.endsWith("Foot") ? 0 : handsDown) : limb[k - 1]!.end;
      const end: number = limb[k]?.start ?? duration;
      contacts.push({
        part,
        kind: "plant",
        start: start / duration,
        end: end / duration,
        support: support[side],
      });
    }
  }

  // On the hands and knees each knee bears on the floor from the instant
  // it lands, as its foot does, while it is in stance; a bear crawl holds
  // its knees over the floor, so they bear nothing. Entered kneeling, the
  // knees already bear; entered crouched, they land with the blend's end.
  if (!bear)
    for (
      const [side, limb] of
      [["left", swings.leftKnee], ["right", swings.rightKnee]] as const
    ) {
      for (let k: number = 0; k <= limb.length; k++) {
        const start: number = k === 0 ? kneesDown : limb[k - 1]!.end;
        const end: number = limb[k]?.start ?? duration;
        if (end > start)
          contacts.push({
            part: `${side}LowerLeg`,
            kind: "bear",
            region: side === "left" ? "kneeLeft" : "kneeRight",
            start: start / duration,
            end: end / duration,
            support: support[side],
          });
      }
    }
  return contacts;
}
