import type {
  IAutoMovieMotionInterval,
  IAutoMovieRandom,
} from "@automovie/interface";

import type { FaceSeen } from "./FaceSeen";
import type { ILedGaze } from "./ILedGaze";
import type { IStep } from "./IStep";
import { saccadeSeconds } from "./saccadeSeconds";

/** The least and the greatest seconds the eyes rest on one feature of a face. Authored. */
const PAUSE: readonly [number, number] = [0.4, 1.2];

/** Where the action points the eyes, from which every angle here is measured. */
const HOME: readonly [number, number] = [0, 0];

/**
 * The jumps of a gaze that goes from one eye to the other to the mouth of
 * whoever it watches, as steps in degrees. It starts where the action points it,
 * and is back there as the next target takes it over.
 */
export function faceSteps(
  { start, end, led, seen, random }: faceSteps.IProps,
): { readonly down: readonly IStep[]; readonly left: readonly IStep[] } {
  const down: IStep[] = [];
  const left: IStep[] = [];
  let draws: number = 0;
  for (const span of [...led].sort((a, b) => a.start - b.start)) {
    const { watched } = span;
    const until: number = Math.min(end, span.end);
    if (watched === undefined || until <= start) continue;
    let at: readonly [number, number] = HOME;
    /** Jump to a point, from a second or so as to be there by it, and return the second of arrival. */
    function jump(
      goal: readonly [number, number],
      second: number,
      by: "from" | "by",
    ): number {
      const taken: number = saccadeSeconds(
        Math.hypot(goal[0] - at[0], goal[1] - at[1]),
      );
      const from: number = by === "from" ? second : second - taken;
      down.push({ start: from, end: from + taken, change: goal[0] - at[0] });
      left.push({ start: from, end: from + taken, change: goal[1] - at[1] });
      at = goal;
      return from + taken;
    }
    let second: number = Math.max(start, span.start);
    for (
      let feature: number = Math.floor(3 * random.float(draws++));;
      ++feature
    ) {
      second += PAUSE[0] + (PAUSE[1] - PAUSE[0]) * random.float(draws++);
      // Whatever it jumps to, it is able to leave again before the span ends.
      if (second + 2 * saccadeSeconds.LONGEST > until) break;
      const goal: readonly [number, number] | undefined = seen(
        watched,
        second,
      )?.[feature %
        3];
      if (!goal) break;
      second = jump(goal, second, "from");
    }
    if (at === HOME) continue;
    // The jump to a target that follows at once carries the eyes home with it.
    jump(
      HOME,
      until,
      led.some((next) => next.start <= until && next.end > until)
        ? "from"
        : "by",
    );
  }
  return { down, left };
}

export namespace faceSteps {
  export interface IProps extends IAutoMovieMotionInterval {
    /** The spans over which the gaze is led. */
    readonly led: readonly ILedGaze[];
    readonly random: IAutoMovieRandom;

    /** What the performer sees of the watched face. */
    seen(watched: string, filmSecond: number): ReturnType<FaceSeen>;
  }
}
