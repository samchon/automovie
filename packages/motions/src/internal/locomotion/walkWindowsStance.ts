import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";

import { WALK_WINDOWS_STEP } from "./WALK_WINDOWS_STEP";
import type { WalkWindowsReadStance as ReadStance } from "./WalkWindowsReadStance";
import { walkReachFootPivot } from "./walkReachFootPivot";

/**
 * Prepare a foot's stances. Returns the reader of one stance's windows: a
 * `plant`, but a `pivot` for each span in which the foot spins on its ball.
 */
export function walkWindowsStance(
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
