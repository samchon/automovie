import type { IAutoMovieCameraFrameEntry } from "@automovie/interface";

export interface ICompileCameraMovePrevious {
  t0: number;
  t1: number;
  framing: IAutoMovieCameraFrameEntry["action"]["framing"];
}
