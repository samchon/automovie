import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

/**
 * Defects discovered while solving an admitted trajectory, caught at the
 * planner boundary. An earlier station, rate or shape can determine whether
 * the remaining trajectory can be computed.
 */
export class MotionTrajectoryFailure extends Error {
  public constructor(
    public readonly errors: readonly IAutoMovieMotionTrajectory.IError[],
  ) {
    super(errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  }
}
