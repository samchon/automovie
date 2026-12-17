import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
} from "@automovie/interface";

export function freePlanPhysicalCoupledTargetsCoordinates(
  joint: IAutoMoviePhysicalJoint,
): number {
  return joint.axes.filter(
    (axis: IAutoMoviePhysicalJointAxis): boolean => axis.maximum > axis.minimum,
  ).length;
}
