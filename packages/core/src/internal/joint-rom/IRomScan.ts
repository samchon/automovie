import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IRomReport } from "./IRomReport";

export type IRomScan = (
  joint: IAutoMovieJointPose,
  report: IRomReport,
  rotation?: IAutoMovieQuaternion,
) => void;
