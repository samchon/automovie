import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanAuditMotion,
} from "@automovie/interface";

import type { FeetPart } from "./FeetPart";
import type { HumanAuditFloor } from "./HumanAuditFloor";
import type { IHumanAuditBearing } from "./IHumanAuditBearing";
import { isHumanAuditBearingContact } from "./isHumanAuditBearingContact";
import { prepareHumanAuditBearing } from "./prepareHumanAuditBearing";
import { readLowerHumanAuditFloor } from "./readLowerHumanAuditFloor";

/** Keep the lowest reachable plane across a foot's support transitions. */
export function prepareHumanAuditFootFloor(
  motion: IAutoMovieMotionHumanAuditMotion,
  side: AutoMovieHumanSide,
  own: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
): (t: number, floor: HumanAuditFloor | null) => HumanAuditFloor | null {
  const part: FeetPart = side === "left" ? "leftFoot" : "rightFoot";
  const bearing: IHumanAuditBearing[] = own
    .filter(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
        w.contact.part === part && isHumanAuditBearingContact(w.contact.kind),
    )
    .map(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): IHumanAuditBearing =>
        prepareHumanAuditBearing(motion, w),
    );
  return (t: number, floor: HumanAuditFloor | null): HumanAuditFloor | null => {
    if (floor === null) return null;
    let last: IHumanAuditBearing | undefined;
    let next: IHumanAuditBearing | undefined;
    for (const b of bearing) {
      if (b.holds(t)) return readLowerHumanAuditFloor(floor, b.ground);
      if (b.end <= t && (last === undefined || b.end > last.end)) last = b;
      if (b.start > t && (next === undefined || b.start < next.start)) next = b;
    }
    return readLowerHumanAuditFloor(
      readLowerHumanAuditFloor(floor, last?.ground ?? null),
      next?.ground ?? null,
    );
  };
}
