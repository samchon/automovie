import type { IWalkLocomoteSwingsSteps } from "./IWalkLocomoteSwingsSteps";
import type { IWalkLocomoteSwingsSwing } from "../walking-terrain/IWalkLocomoteSwingsSwing";
import type { IWalkStepFootFlight } from "../../internal/walk-step-schedule/IWalkStepFootFlight";

/*
 * Enumerate every swing of the schedule: the one landing in each stance that
 * begins after the start, read from the foot's schedule between that stance and
 * the one before it, so each carries the schedule's own toe-off and heel-strike
 * seconds.
 * Parameter steps: The walk's step schedule.
 * Returns: The swings of both feet in toe-off order.
 */
export function walkLocomoteSwings(
  steps: IWalkLocomoteSwingsSteps,
): IWalkLocomoteSwingsSwing[] {
  const swings: IWalkLocomoteSwingsSwing[] = [];
  for (const side of ["left", "right"] as const) {
    let left: number = 0;
    for (const stance of steps.stances) {
      if (stance.side !== side) continue;
      if (stance.start > 0) {
        const swing: IWalkStepFootFlight | undefined = steps.foot(
          side,
          (left + stance.start) / 2,
        ).swing;
        if (swing !== undefined)
          swings.push({
            side,
            place: swing.place,
            off: swing.off,
            on: swing.on,
          });
      }
      left = stance.end;
    }
  }
  return swings.sort(
    (a: IWalkLocomoteSwingsSwing, b: IWalkLocomoteSwingsSwing): number =>
      a.off - b.off,
  );
}
