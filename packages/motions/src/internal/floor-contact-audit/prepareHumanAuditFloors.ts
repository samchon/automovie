import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import type { HumanAuditFloor } from "./HumanAuditFloor";
import type { IHumanAuditBearing } from "./IHumanAuditBearing";
import { isHumanAuditBearingContact } from "./isHumanAuditBearingContact";
import { prepareHumanAuditBearing } from "./prepareHumanAuditBearing";
import { readLowerHumanAuditFloor } from "./readLowerHumanAuditFloor";

/** Read the declared plane under the body, including the last plane in flight. */
export function prepareHumanAuditFloors(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  own: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
): (t: number) => HumanAuditFloor | null {
  function rest(
    w: IAutoMovieMotionHumanAuditMotion.IWindow,
  ): boolean {
    return (
      w.contact.support.kind === "ground" &&
      w.contact.socket !== undefined &&
      w.contact.support.frame === undefined &&
      w.contact.support.height !== undefined
    );
  }
  const bearing: IHumanAuditBearing[] = own
    .filter(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
        isHumanAuditBearingContact(w.contact.kind) &&
        // A raised rest a sole point isHumanAuditBearingContact on (a stirrup's tread, a footrest:
        // a declared socket at a declared height) holds that point, not a
        // plane: the toes of a foot standing on a stirrup by its ball hang
        // past the tread, so the floor stays the ground the person stood on.
        !rest(w),
    )
    .map(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): IHumanAuditBearing =>
        prepareHumanAuditBearing(motion, w),
    );
  const water: ((t: number) => boolean) | undefined =
    motion.water === undefined ? undefined : motion.water(subject);
  return (t: number): HumanAuditFloor | null => {
    let lowest: HumanAuditFloor | null = null;
    let borne: boolean = false;
    let last: IHumanAuditBearing | undefined;
    for (const b of bearing) {
      if (b.holds(t)) {
        if (b.ground !== null)
          lowest =
            lowest === null ? b.ground : readLowerHumanAuditFloor(lowest, b.ground);
        else borne = true;
      } else if (b.end <= t && (last === undefined || b.end > last.end))
        last = b;
    }
    if (lowest !== null) return lowest;
    if (borne || water?.(t) === true) return null;
    return last === undefined ? 0 : last.ground;
  };
}
