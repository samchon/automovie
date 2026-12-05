import type { IAutoMovieMotionHumanOperateDrive, IAutoMovieMotionPropDrive } from "@automovie/interface";

import type { IClock as IOperateDriveClock } from "./IClock";

/**
 * The drive an operation publishes for its part: the travel at the stroke's
 * minimum-jerk progress from `strokeStart` to `strokeEnd`, the progress the
 * hand's path is read at.
 * Parameter part: The part.
 * Parameter clock: The operation's clock.
 * Returns: The drive.
 */
export function drive(
  part: IAutoMovieMotionHumanOperateDrive.IPart,
  clock: IOperateDriveClock,
): IAutoMovieMotionPropDrive {
  const ratio: (t: number) => number = clock.ratio(
    "strokeStart",
    "strokeEnd",
  );
  return {
    prop: part.prop,
    articulation: part.articulation,
    start: clock.time("strokeStart") / clock.end,
    end: clock.time("strokeEnd") / clock.end,
    travel: (t: number): number => part.base + part.amount * ratio(t),
  };
}
