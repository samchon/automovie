import type { IAutoMoviePerformShotCoverageJob } from "@automovie/interface";

export interface IPerformShotCameras {
  liveCamera: string | null;
  coverageJobs: IAutoMoviePerformShotCoverageJob[];
}
