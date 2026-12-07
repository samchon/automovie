import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
} from "@automovie/interface";

export interface IResolvePhysicalSupportRedundancyCoordinate {
  /*
   * The joint's position among the input's joints.
   */
  at: number;
  joint: IAutoMoviePhysicalJoint;
  axis: IAutoMoviePhysicalJointAxis;
}
