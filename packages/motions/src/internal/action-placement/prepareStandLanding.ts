import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

import { standSwingLeg } from "../foot-support/standSwingLeg";
import { BLEND } from "./BLEND";
import type { prepareLocate } from "./prepareLocate";

/**
 * Open the swing foot's plant when the incoming stand reaches its rest pose.
 *
 * The stand supplies the resting ankle. The cut carries the outgoing foot
 * to it over the inertialization interval (Bollo, GDC 2018). Only the other
 * foot bears during that interval, including on a replay of the placement.
 */
export function prepareStandLanding(
  locate: ReturnType<ReturnType<typeof prepareLocate>>,
  name: AutoMovieMotionHumanActionKey,
  entry: IAutoMovieMotionHumanEntryState,
  cut: IAutoMovieMotionHumanInterruptRow | undefined,
  entrySecond: number,
): ReturnType<ReturnType<typeof prepareLocate>> {
  if (
    name !== "stand" ||
    cut?.kind !== "inertialize" ||
    cut.blend === 0
  )
    return locate;
  const landing: number = entrySecond + (cut.blend ?? BLEND);
  return (
    motion: IAutoMovieMotionHumanPrepared,
  ): IAutoMovieMotionHumanPrepared => {
    const leg: ReturnType<typeof standSwingLeg> = standSwingLeg(
      name,
      entry,
      motion,
    );
    if (leg === undefined) return locate(motion);
    const swing: "leftFoot" | "rightFoot" = leg.limb === "leftLeg"
      ? "leftFoot"
      : "rightFoot";
    const start: number = landing / motion.end;
    const contacts: IAutoMovieMotionHumanPreparedContact[] = [];
    for (const contact of motion.contacts) {
      if (
        contact.part !== swing ||
        contact.kind !== "plant" ||
        contact.start >= start
      )
        contacts.push(contact);
      else if (contact.end >= start) contacts.push({ ...contact, start });
    }
    return locate({ ...motion, contacts });
  };
}
