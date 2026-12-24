import type {
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export type RideState = Pick<Reader.ISubject, "root" | "velocity" | "angularVelocity"> & {
  readonly legs?: readonly IAutoMovieJointPose[];
  readonly trunk?: readonly IAutoMovieJointPose[];
};
