import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";
import { walkReachFootPivot } from "./walkReach";

/*
 * The events and contact windows of a gait's footstep plan.
 * Parameter steps: The gait's footstep plan.
 * Returns: The plan's named instants and its stances' windows, in the stances'
 * order, as shares of the plan's duration.
 */
export function walkWindows(
  steps: IAutoMovieMotionHumanWalkSteps.IPlan,
): IWindows {
  const left: ReadStance = prepareStance(steps, "left");
  const right: ReadStance = prepareStance(steps, "right");
  const events: IAutoMovieMotionEvent[] = walkWindowsEvents(steps);
  return {
    events,
    contacts: steps.stances.flatMap(
      (stance): IAutoMovieMotionHumanContactWindow[] =>
        (stance.side === "left" ? left : right)(stance.from, stance.to),
    ),
  };
}

/*
 * Prepare a foot's stances. Returns the reader of one stance's windows: a
 * `plant`, but a `pivot` for each span in which the foot spins on its ball.
 */
function prepareStance(
  steps: IAutoMovieMotionHumanWalkSteps.IPlan,
  side: AutoMovieHumanSide,
): ReadStance {
  const duration: number = steps.duration;
  const part: "leftFoot" | "rightFoot" =
    side === "left" ? "leftFoot" : "rightFoot";
  function spins(t: number): boolean {
    return walkReachFootPivot(steps.yaw(t), steps.foot(side, t)) !== 0;
  }
  function window(
    spinning: boolean,
    start: number,
    end: number,
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part,
      kind: spinning ? "pivot" : "plant",
      from: start / duration,
      to: end / duration,
      support: { kind: "ground" },
    };
  }
  return (
    first: number,
    end: number,
  ): IAutoMovieMotionHumanContactWindow[] => {
    const windows: IAutoMovieMotionHumanContactWindow[] = [];
    let start: number = first;
    let spinning: boolean = spins(first);
    for (
      let t: number = first + WALK_WINDOWS_STEP;
      t < end - 1e-9;
      t += WALK_WINDOWS_STEP
    ) {
      const now: boolean = spins(t);
      if (now === spinning) continue;
      windows.push(window(spinning, start, t));
      start = t;
      spinning = now;
    }
    return [...windows, window(spinning, start, end)];
  };
}

/* A stance's windows, from its first and its last second. */
type ReadStance = (
  first: number,
  end: number,
) => IAutoMovieMotionHumanContactWindow[];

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

/*
 * The spacing, seconds, at which a stance is read for its spin: half a frame
 * at 60 frames a second.
 */
export const WALK_WINDOWS_STEP: number = 1 / 120;

/*
 * The distinct events and contact windows on a gait's clock.
 */
interface IWindows {
  events: IAutoMovieMotionEvent[];
  contacts: IAutoMovieMotionHumanContactWindow[];
}

// Cadence fitting reads only the gait's named times. Contact scans are
// done once on the final footprint plan.
export function walkWindowsEvents(
  steps: IAutoMovieMotionHumanWalkSteps.IPlan,
): IAutoMovieMotionEvent[] {
  return steps.events.map(
    (event): IAutoMovieMotionEvent => ({
      name: event.name,
      share: event.seconds / steps.duration,
    }),
  );
}
