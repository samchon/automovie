import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IDistributePhysicalSupportWrenchForce {
  bone: string;
  point: IAutoMovieVector3;
  force: IAutoMovieVector3;
  friction: number;
}
