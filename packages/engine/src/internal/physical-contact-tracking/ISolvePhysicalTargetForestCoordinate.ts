import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
} from "@automovie/interface";

export interface ISolvePhysicalTargetForestCoordinate {
  /**
   * The joint's position among the selected joints.
   */
  at: number;
  joint: IAutoMoviePhysicalJoint;
  axis: IAutoMoviePhysicalJointAxis;
}
