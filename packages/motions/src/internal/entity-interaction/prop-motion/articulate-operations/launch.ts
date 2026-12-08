import type { IAutoMovieMotionProfile } from "@automovie/interface";

import { prepareMonotoneInverse } from "../../../nonhuman-transport/prepareMonotoneInverse";

/**
 * The first second a profile reaches a value, inside the window where it moves
 * one way: its whole move, or a pendulum's first half swing.
 */
export function launch(
  profile: IAutoMovieMotionProfile,
  plan: IAutoMovieMotionProfile.IPlan,
  period: number | undefined,
  value: number,
): number {
  const end: number =
    profile.type === "pendulum"
      ? plan.start + period! / 2
      : profile.type === "damped"
        ? // e^-64 of the way left: the closer has reached the value or never will.
          plan.start + 64 / (2 * Math.PI * profile.frequency)
        : plan.end;
  const first: number = plan.at(plan.start).value;
  const last: number = plan.at(end).value;
  // Measured along the direction the value moves, the profile never falls.
  const sign: number = last >= first ? 1 : -1;
  return prepareMonotoneInverse(
    (t: number): number => sign * plan.at(t).value,
    plan.start,
    end,
  )(sign * value);
}
