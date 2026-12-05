import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

export type ISteerCrowdTrajectory = Pick<
  IAutoMovieIntegrateMotionTrajectory.ITrajectory,
  "times" | "at"
>;
