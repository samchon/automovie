import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IProjectPhysicalJointVelocityAxis {
  read: (v: IAutoMovieVector3) => number;
  unit: IAutoMovieVector3;
  minimum: number;
  maximum: number;
}
