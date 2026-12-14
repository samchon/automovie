import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IProjectPhysicalJointVelocityConstraint {
  gradient: IAutoMovieVector3;
  minimum: number;
  maximum: number;
}
