import type { IAutoMoviePerformShotCoverageJob } from "@automovie/interface";

/** The live camera and the coverage jobs a shot compiles. */
export interface IPerformShotCameras {
  liveCamera: string | null;
  coverageJobs: IAutoMoviePerformShotCoverageJob[];
}
