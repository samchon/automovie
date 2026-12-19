import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanMotionDrives } from "../../held-stroke/humanMotionDrives";
import { readHumanOccupiedHand } from "../../law/readHumanOccupiedHand";
import { gripSecond } from "../../prop-custody/gripSecond";
import type { IHoldAdmission } from "./IHoldAdmission";
import type { ITakeover } from "./ITakeover";
import { cutHolds } from "./cutHolds";

/**
 * Settle what a newly planned action does to the props its performer holds,
 * whether it carries the body or rides a carrier: a grip window on a held
 * prop takes that hand over from the hold, any other use of a holding hand is
 * refused, and the props the action leaves held become holds of its own.
 */
export function hold(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: Omit<IAutoMovieMotionHumanSegment, "composed">,
  riding: boolean,
  cutEntry?: number,
): IAutoMovieResult<IHoldAdmission, IAutoMovieMotionError, null> {
  const motion: IAutoMovieMotionHumanPrepared = segment.motion;
  const cut: ReturnType<typeof cutHolds> | undefined =
    cutEntry === undefined
      ? undefined
      : cutHolds(person, cutEntry, segment.entryTime);
  const active: readonly IAutoMovieMotionHumanSegment.IHeld[] =
    cut?.active ?? person.holds.filter(({ end }): boolean => end === Infinity);
  const takeovers: ITakeover[] = [];
  for (const held of active) {
    const hand: "leftHand" | "rightHand" =
      held.side === "left" ? "leftHand" : "rightHand";
    const take:
      | IAutoMovieMotionHumanPreparedContact
      | undefined = motion.contacts.find(
      (c: IAutoMovieMotionHumanPreparedContact): boolean =>
        c.part === hand &&
        c.kind === "grip" &&
        c.support.kind === "prop" &&
        c.support.carries !== false &&
        c.support.subject === held.prop &&
        segment.offset + gripSecond(motion, c.start) <= segment.end + 1e-9 &&
        segment.offset + gripSecond(motion, c.end) >= segment.entryTime - 1e-9,
    );
    if (take !== undefined) {
      takeovers.push({
        held,
        end: Math.max(
          held.start,
          segment.entryTime,
          segment.offset + gripSecond(motion, take.start),
        ),
      });
    } else if (humanMotionDrives(motion, held.side)) {
      return readHumanOccupiedHand(
        segment.name,
        held.side,
        held.prop,
        active.some((h): boolean => h.side !== held.side),
        held.source === undefined
          ? "the film's start"
          : `${held.source.name} (${held.source.id})`,
        segment.entryTime,
      );
    }
  }
  return { success: true, value: { cut: cut?.apply, place } };

  function place(placed: IAutoMovieMotionHumanSegment): void {
    for (const { held, end } of takeovers) {
      held.end = end;
      // A closed hold names the action that took it over, for cut rollback.
      held.takenBy = segment.entry;
      if (riding) held.riding = true;
    }
    for (const hold of motion.holds) {
      // Use a pinned catch's admitted film second at a coincident cut.
      const from: number = hold.caught?.at ??
        segment.offset + gripSecond(motion, hold.start);
      if (
        from > segment.end + 1e-9 ||
        ((hold.caught !== undefined || hold.rebound !== undefined) &&
          from < segment.entryTime - 1e-9)
      )
        continue;
      const hand: "leftHand" | "rightHand" =
        hold.side === "left" ? "leftHand" : "rightHand";
      let gripEnd: number | undefined;
      for (const contact of motion.contacts) {
        if (
          contact.part !== hand ||
          contact.kind !== "grip" ||
          contact.support.kind !== "prop" ||
          contact.support.carries === false ||
          contact.support.subject !== hold.prop
        )
          continue;
        const start: number = segment.offset + gripSecond(motion, contact.start);
        const end: number = segment.offset + gripSecond(motion, contact.end);
        if (start <= from + 1e-9 && from <= end + 1e-9)
          gripEnd = Math.max(gripEnd ?? -Infinity, end);
      }
      person.holds.push({
        side: hold.side,
        prop: hold.prop,
        fingers: hold.fingers ?? {},
        source: placed,
        ...(hold.site === undefined ? {} : { site: hold.site }),
        ...(hold.grip === undefined ? {} : { grip: hold.grip }),
        ...(hold.axialRoll === undefined ? {} : { axialRoll: hold.axialRoll }),
        ...(hold.use === undefined ? {} : { use: hold.use }),
        start: from,
        ...(hold.caught === undefined ? {} : { caught: hold.caught }),
        ...(hold.rebound === undefined ? {} : { rebound: hold.rebound }),
        end: gripEnd !== undefined && gripEnd < segment.end - 1e-9
          ? gripEnd
          : Infinity,
      });
    }
  }
}
