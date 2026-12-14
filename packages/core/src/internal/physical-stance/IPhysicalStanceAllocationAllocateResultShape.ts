import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IPhysicalStanceAllocationAllocateResultShape {
  pressure: IAutoMovieVector3;
  pivot: IAutoMovieVector3;
  clamped: boolean;
  strategy?: IAutoMovieVector3;
}
