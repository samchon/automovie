import type { IAutoMovieVector3 } from "@automovie/interface";

/** The trunk's lean from its intended attitude and its angular velocity. */
export interface IPhysicalStanceHipTrunkTurning {
  lean: IAutoMovieVector3;
  rate: IAutoMovieVector3;
}
