import type { IAutoMovieMotionProfile } from "@automovie/interface";

import { prepareMonotoneInverse } from "../../../nonhuman-transport/prepareMonotoneInverse";

/**
 * Read the first second a profile reaches a value.
 *
 * Every admitted profile moves one way over its whole move, and a pendulum over
 * its first half swing, so one bisection to adjacent doubles finds the passing.
 *
 * @param plan The planned profile.
 * @param period A pendulum's period, seconds.
 * @returns The reader of a value's passing: infinity for a value never reached.
 */
export function readProfilePassing(
  plan: IAutoMovieMotionProfile.IPlan,
  period: number | undefined,
): (value: number) => number {
  const end: number =
    period === undefined
      ? readProfilePassing.settled(plan, period)
      : plan.start + period / 2;
  const sign: number = plan.at(end).value >= plan.at(plan.start).value ? 1 : -1;
  const when: (value: number) => number = prepareMonotoneInverse(
    (t: number): number => sign * plan.at(t).value,
    plan.start,
    end,
  );
  return (value: number): number => when(sign * value);
}

export namespace readProfilePassing {
  /**
   * The second a profile has come to rest, or has swung once and repeats.
   *
   * A critically damped closer never rests. After 64 of its time constants the
   * share left, `e^-64`, is under a double's spacing of any value it approaches.
   */
  export function settled(
    { start, end, profile }: IAutoMovieMotionProfile.IPlan,
    period: number | undefined,
  ): number {
    if (period !== undefined) return start + period;
    return profile.type === "damped"
      ? start + 64 / (2 * Math.PI * profile.frequency)
      : end;
  }
}
