import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanPianoPedal } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * The damper pedal's stroke clock: which strokes a pedalling admits, and how
 * far down the pedal is at any instant.
 */
export namespace pianoPedalStroke {
  /*
   * Admit the strokes: at least one, each with `0 < from < at <= release < to <
   * duration`, none starting before the previous one ended.
   */
  export function admit(
    presses: readonly IAutoMovieMotionHumanPianoPedal.IPress[],
    duration: number,
  ): void {
    if (presses.length === 0)
      refuse(
        "duration",
        duration,
        "provide a duration and at least one stroke",
      );
    let previous: number = 0;
    for (const { start: from, time: at, release, end: to } of presses) {
      if (
        0 >= from ||
        previous > from ||
        from >= at ||
        at > release ||
        release >= to ||
        to >= duration
      )
        refuse(
          "presses",
          from,
          "use disjoint ordered strokes, with time for approach and recovery",
        );
      previous = to;
    }
  }

  /*
   * The pedal's travel fraction at a second: 0 between strokes, 1 from a
   * stroke's `at` to its `release`, and a minimum-jerk share of the press and
   * of the release in between.
   */
  export function prepareTravel(
    presses: readonly IAutoMovieMotionHumanPianoPedal.IPress[],
  ): (t: number) => number {
    const after: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        presses.length,
        (index: number): number => presses[index]!.end,
      );
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (t: number): number => {
      const press: IAutoMovieMotionHumanPianoPedal.IPress | undefined =
        presses[after(t)];
      if (press === undefined || t <= press.start) return 0;
      if (t >= press.time && t <= press.release) return 1;
      // Read the release from its remaining fraction to keep travel
      // nonnegative.
      const ratio: number =
        t < press.time
          ? (t - press.start) / (press.time - press.start)
          : (press.end - t) / (press.end - press.release);
      return Math.min(1, share(ratio));
    };
  }
}

/*
 * Report a stroke clock the author can correct.
 */
function refuse(axis: string, value: number, fix: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason: "the right-foot damper action cannot be placed",
    fix,
  });
}
