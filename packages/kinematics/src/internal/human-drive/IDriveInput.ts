import type { IAutoMovieMotionHumanDriveKeys, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

export interface IDriveInput {
  readonly row: Reader.IAction;
  readonly keys: IAutoMovieMotionHumanDriveKeys["keys"];
  readonly path: readonly (string | number)[];
}
