import type { IAutoMovieCameraFrameEntry } from "@automovie/interface";

/** The span and framing of the previous framed camera action. */
export interface ICompileCameraMovePrevious {
  t0: number;
  t1: number;
  framing: IAutoMovieCameraFrameEntry["action"]["framing"];
}
