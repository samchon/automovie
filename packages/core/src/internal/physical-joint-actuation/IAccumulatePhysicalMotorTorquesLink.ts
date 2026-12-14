import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

export interface IAccumulatePhysicalMotorTorquesLink {
  index: number;
  joint: IAutoMoviePhysicalJoint;
  parent: number;
}
