import type {
  IAutoMovieCrowdAgent,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionInterval,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Emit the requested trajectory samples on the film grid, clamped at its end. */
export function sampleCrowdTrajectories(
  trajectories: readonly Pick<IAutoMovieCrowdAgent.ITrajectory, "at">[],
  interval: IAutoMovieMotionInterval,
  step: number,
  stride: number,
): IAutoMovieMotionHumanFormation.ISample[][] {
  const count: number = Math.ceil((interval.end - interval.start) / step);
  const samples: IAutoMovieMotionHumanFormation.ISample[][] = trajectories.map(
    (): IAutoMovieMotionHumanFormation.ISample[] => [],
  );
  // Sample all agents at one film second before seeking to the next.
  // Their trajectory readers share that interpolation of the crowd state.
  for (let k: number = 0; k <= count; k += stride) {
    const time: number = Math.min(interval.end, interval.start + k * step);
    for (const [i, trajectory] of trajectories.entries()) {
      const position: IAutoMovieVector3 = trajectory.at(time).position;
      samples[i]!.push({ time, x: position.x, y: 0, z: position.z });
    }
  }
  return samples;
}
