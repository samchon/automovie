import type { AutoMovieHumanSide } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanCaneSweepTouchesTouch } from "./IHumanCaneSweepTouchesTouch";
import { HUMAN_CANE_SWEEP_TOUCHES_REACH } from "./HUMAN_CANE_SWEEP_TOUCHES_REACH";
import { HUMAN_CANE_SWEEP_TOUCHES_RETURN } from "./HUMAN_CANE_SWEEP_TOUCHES_RETURN";
import { HUMAN_CANE_SWEEP_TOUCHES_RATE } from "./HUMAN_CANE_SWEEP_TOUCHES_RATE";

/**
 * A long cane's touches over a walk: the walk's legs are read at `RATE` while
 * the hand holds the cane pose (after `REACH` to it and before `RETURN` from
 * it), and each landing, a leg becoming planted, puts the tip down on the side
 * opposite the landing foot, as the two-point touch places it.
 * Parameter planted: Which legs the walk plants at a second.
 * Parameter duration: The sweep's seconds.
 * Returns: The touches in order.
 * When the walk lands no foot within the sweep.
 */
export function humanCaneSweepTouches(
  planted: (t: number) => Record<AutoMovieHumanSide, boolean>,
  duration: number,
): IHumanCaneSweepTouchesTouch[] {
  const ready: number = Math.min(HUMAN_CANE_SWEEP_TOUCHES_REACH, duration / 2);
  const relax: number = Math.max(
    duration / 2,
    duration - HUMAN_CANE_SWEEP_TOUCHES_RETURN,
  );
  const touches: IHumanCaneSweepTouchesTouch[] = [];
  const steps: number = Math.ceil(duration * HUMAN_CANE_SWEEP_TOUCHES_RATE);
  let before: Record<AutoMovieHumanSide, boolean> | undefined;
  for (let k: number = 0; k <= steps; ++k) {
    const t: number = (k / steps) * duration;
    if (t < ready || t > relax) continue;
    const now: Record<AutoMovieHumanSide, boolean> = planted(t);
    if (before !== undefined)
      for (const foot of ["left", "right"] as const)
        if (now[foot] && !before[foot])
          touches.push({ time: t, side: foot === "left" ? "right" : "left" });
    before = now;
  }
  if (touches.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "duration",
      value: duration,
      reason: "the walk lands no foot within the sweep",
      fix: "sweep over a walk of at least one step",
    });
  return touches;
}

export { HUMAN_CANE_SWEEP_TOUCHES_RATE } from "./HUMAN_CANE_SWEEP_TOUCHES_RATE";

export { HUMAN_CANE_SWEEP_TOUCHES_RETURN } from "./HUMAN_CANE_SWEEP_TOUCHES_RETURN";

export { HUMAN_CANE_SWEEP_TOUCHES_REACH } from "./HUMAN_CANE_SWEEP_TOUCHES_REACH";

export { HUMAN_CANE_SWEEP_TOUCHES_LIFT } from "./HUMAN_CANE_SWEEP_TOUCHES_LIFT";

export type { IHumanCaneSweepTouchesTouch } from "./IHumanCaneSweepTouchesTouch";

export type { IHumanCaneSweepTouchesTip } from "./IHumanCaneSweepTouchesTip";

export { prepareHumanCaneSweepTouchesTip } from "./prepareHumanCaneSweepTouchesTip";
