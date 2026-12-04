import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";

import { WALK_WINDOWS_STEP } from "./WALK_WINDOWS_STEP";
import { walkReachFootPivot } from "./walkReachFootPivot";
import { walkWindowsEvents } from "../../internal/walk-cadence/walkWindowsEvents";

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
        (stance.side === "left" ? left : right)(stance.start, stance.end),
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
  const duration: number = steps.end;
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
      start: start / duration,
      end: end / duration,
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
 * The distinct events and contact windows on a gait's clock.
 */
interface IWindows {
  events: IAutoMovieMotionEvent[];
  contacts: IAutoMovieMotionHumanContactWindow[];
}
