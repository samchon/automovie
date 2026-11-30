import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";

import { walkReach } from "./walkReach";

/*
 * The events and contact windows of a gait's footstep plan.
 * Parameter steps: The gait's footstep plan.
 * Returns: The plan's named instants and its stances' windows, in the stances'
 * order, as shares of the plan's duration.
 */
export function walkWindows(
  steps: IAutoMovieMotionHumanWalkSteps.IPlan,
): IWindows {
  const duration: number = steps.duration;
  const events: IAutoMovieMotionEvent[] = walkWindows.events(steps);
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];
  for (const stance of steps.stances) {
    const part: OfPart = stance.side === "left" ? "leftFoot" : "rightFoot";
    function push(kind: OfPushKind, from: number, to: number): void {
      contacts.push({
        part,
        kind,
        from: from / duration,
        to: to / duration,
        support: { kind: "ground" },
      });
    }
    let start: number = stance.from;
    function spins(t: number): boolean {
      return (
        walkReach.footPivot(steps.yaw(t), steps.foot(stance.side, t)) !== 0
      );
    }
    let spinning: boolean = spins(stance.from);
    for (
      let t: number = stance.from + walkWindows.STEP;
      t < stance.to - 1e-9;
      t += walkWindows.STEP
    ) {
      const now: boolean = spins(t);
      if (now === spinning) continue;
      push(spinning ? "pivot" : "plant", start, t);
      start = t;
      spinning = now;
    }
    push(spinning ? "pivot" : "plant", start, stance.to);
  }
  return { events, contacts };
}

/*
 * What a stepping gait declares of its footstep plan, as shares of its length:
 * each named instant, and the floor contacts, each foot's stance a `plant` but
 * for the spans in which the foot spins on its ball, which are a `pivot` on its
 * toe pad.
 *
 * A pelvis turned from a stance foot further than the hip rotates is taken by
 * spinning on the ball of that foot (`walkReach.pelvis`), as a person spins on
 * the stance foot in a spin turn (Hase and Stein 1999). The foot then turns on
 * the floor about its toe pad, so it is declared as turning about the contact
 * there, never as fixed.
 */
export namespace walkWindows {
  // Cadence fitting reads only the gait's named times. Contact scans are
  // done once on the final footprint plan.
  export function events(
    steps: IAutoMovieMotionHumanWalkSteps.IPlan,
  ): IAutoMovieMotionEvent[] {
    return steps.events.map(
      (event): IAutoMovieMotionEvent => ({
        name: event.name,
        share: event.seconds / steps.duration,
      }),
    );
  }

  /*
   * The spacing, seconds, at which a stance is read for its spin: half a frame
   * at 60 frames a second.
   */
  export const STEP: number = 1 / 120;
}

/*
 * The alternatives of `OfPushKind`'s site.
 */
type OfPushKind = "plant" | "pivot";

/*
 * The alternatives of `OfPart`'s site.
 */
type OfPart = "leftFoot" | "rightFoot";

/*
 * The distinct events and contact windows on a gait's clock.
 */
interface IWindows {
  events: IAutoMovieMotionEvent[];
  contacts: IAutoMovieMotionHumanContactWindow[];
}
