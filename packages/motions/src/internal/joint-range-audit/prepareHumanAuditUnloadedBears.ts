import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { prepareHumanAuditWindowHold } from "../floor-contact-audit/prepareHumanAuditWindowHold";

/** A plant holds this second if any window for the foot holds it. */
export function prepareHumanAuditUnloadedBears(
  motion: IAutoMovieMotionHumanAuditMotion,
  plants: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
  part: "leftFoot" | "rightFoot",
): (t: number) => boolean {
  const holds: readonly ((t: number) => boolean)[] = plants
    .filter(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
        w.contact.part === part,
    )
    .map(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): ((t: number) => boolean) =>
        prepareHumanAuditWindowHold(motion, w),
    );
  return (t: number): boolean =>
    holds.some((held: (t: number) => boolean): boolean => held(t));
}
