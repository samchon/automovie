import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { SupportTrajectoryWrite } from "./SupportTrajectoryWrite";

/**
 * Apply writers in order.
 * Parameter writes: The writers; none when undefined.
 * Returns: The written posture, by the posture they start from and the
 * interval's ratio.
 */
export function prepareSupportTrajectoryApply(
  writes: readonly SupportTrajectoryWrite[] | undefined,
): SupportTrajectoryWrite {
  if (writes === undefined) return (posture) => posture;
  return (posture, ratio) =>
    writes.reduce(
      (
        current: IAutoMovieMotionHumanPosture,
        write: SupportTrajectoryWrite,
      ): IAutoMovieMotionHumanPosture => write(current, ratio),
      posture,
    );
}
