import type { IAutoMovieVector3 } from "@automovie/interface";

/** A mobile shoulder's sagittal blade, full offset and remaining leg reach. */
export interface ILeggedPoseShoulder {
  blade: IAutoMovieVector3;
  offset: IAutoMovieVector3;
  span: number;
}
