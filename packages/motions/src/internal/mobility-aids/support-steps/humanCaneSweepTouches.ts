import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/*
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
): humanCaneSweepTouches.ITouch[] {
  const ready: number = Math.min(humanCaneSweepTouches.REACH, duration / 2);
  const relax: number = Math.max(
    duration / 2,
    duration - humanCaneSweepTouches.RETURN,
  );
  const touches: humanCaneSweepTouches.ITouch[] = [];
  const steps: number = Math.ceil(duration * humanCaneSweepTouches.RATE);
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

/*
 * The cane's touches.
 */
export namespace humanCaneSweepTouches {
  /*
   * The rate the walk's steps are read at, per second: two 60 Hz frames resolve
   * a landing.
   */
  export const RATE: number = 60;

  /*
   * How far before its span ends the arm leaves the cane pose, seconds
   * (provisional: a short return).
   */
  export const RETURN: number = 0.3;

  /*
   * How long the arm takes to the cane pose, seconds (provisional: a reach).
   */
  export const REACH: number = 0.5;

  /*
   * The most the tip rises between touches, metres: no more than an inch above
   * the ground (APH, Orientation and mobility, the two-point touch).
   */
  export const LIFT: number = 0.025;

  /*
   * One touch: when, and on which side of the walker the tip comes down.
   */
  export interface ITouch {
    /*
     * Seconds since the sweep's start.
     */
    time: number;

    /*
     * The walker's side the tip touches: opposite the foot that lands.
     */
    side: AutoMovieHumanSide;
  }

  /*
   * The tip's place across the walker and above the floor.
   */
  export interface ITip {
    /*
     * Metres toward the walker's left.
     */
    lateral: number;

    /*
     * Metres above the floor.
     */
    height: number;
  }

  /*
   * Prepare the tip at a second: resting on the first touch's place before it
   * and on the last's after it, and between two touches crossing on a
   * minimum-jerk share, lifted at most `LIFT` (two-point) or sliding on the
   * floor (constant contact).
   * Parameter touches: The touches in order.
   * Parameter wide: How far to either side the tip touches, metres.
   * Parameter twoPoint: Whether the tip lifts between touches.
   * Returns: The reader of the tip's lateral place and height, from the seconds
   * since the sweep's start.
   */
  export function prepareTip(
    touches: readonly ITouch[],
    wide: number,
    twoPoint: boolean,
  ): (t: number) => ITip {
    const marks: readonly IMark[] = touches.map(
      (touch: ITouch): IMark => ({
        time: touch.time,
        sign: touch.side === "left" ? 1 : -1,
      }),
    );
    const first: number = marks[0]!.sign * wide;
    const last: number = marks.at(-1)!.sign * wide;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const next: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        marks.length,
        (index: number): number => marks[index]!.time,
      );
    return (t: number): ITip => {
      const i: number = next(t);
      if (i === 0) return { lateral: first, height: 0 };
      if (i === marks.length) return { lateral: last, height: 0 };
      const a: IMark = marks[i - 1]!;
      const b: IMark = marks[i]!;
      const s: number = (t - a.time) / (b.time - a.time);
      return {
        lateral: (a.sign + (b.sign - a.sign) * share(s)) * wide,
        height: twoPoint ? LIFT * Math.sin(Math.PI * s) : 0,
      };
    };
  }

  /*
   * A touch's second and the sign of its side, 1 for the left.
   */
  interface IMark {
    time: number;
    sign: number;
  }
}
