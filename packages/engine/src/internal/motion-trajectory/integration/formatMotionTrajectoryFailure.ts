import type { AutoMovieEngineMotionTrajectoryFailure } from "../../../motion/AutoMovieEngineMotionTrajectoryFailure";

/** Include the last rejected step when the time resolution stops integration. */
export function formatMotionTrajectoryFailure(
  time: number,
  rejection: AutoMovieEngineMotionTrajectoryFailure.IConstructRejection | undefined,
): string {
  return (
    `integrateMotionTrajectory: the step shrank below the resolution of ${time} s` +
    (rejection === undefined
      ? ""
      : `; last rejection ${rejection.kind}, h ${rejection.step} s, RMS ${rejection.rms}, physical ${rejection.physical}, probe ${rejection.probe?.time} s`)
  );
}
