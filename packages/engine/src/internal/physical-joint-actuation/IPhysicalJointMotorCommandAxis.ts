import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IPhysicalJointMotorCommandAxis {
  axis: IAutoMoviePhysicalJointAxis;
  read: (v: IAutoMovieVector3) => number;
  passive: number;
  reverse: number;
}
