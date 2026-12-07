import type { IAutoMovieMotionHumanSimulation } from "@automovie/interface";

import type { IHumanAuditInterval } from "./IHumanAuditInterval";
import type { IHumanAuditOwnedSegment } from "./IHumanAuditOwnedSegment";
import type { IHumanAuditOwnedWindow } from "./IHumanAuditOwnedWindow";
import { readHumanAuditOwnedWindow } from "./readHumanAuditOwnedWindow";
import { subtractHumanAuditInterval } from "./subtractHumanAuditInterval";

/** Keep film intervals where the solver owns neither foot. */
export function readHumanAuditUnsolvedIntervals(
  simulations: readonly IAutoMovieMotionHumanSimulation[],
  subject: string,
  start: number,
  end: number,
): IHumanAuditInterval[] {
  let pieces: IHumanAuditInterval[] = [{ start, end }];
  for (const record of simulations) {
    const taken: IHumanAuditOwnedWindow | null = readHumanAuditOwnedWindow(
      record,
      subject,
    );
    if (
      taken === null ||
      !taken.segments.some(
        (segment: IHumanAuditOwnedSegment): boolean =>
          segment.taken &&
          (segment.part === "leftFoot" || segment.part === "rightFoot"),
      )
    )
      continue;
    pieces = subtractHumanAuditInterval(pieces, taken);
  }
  return pieces;
}
