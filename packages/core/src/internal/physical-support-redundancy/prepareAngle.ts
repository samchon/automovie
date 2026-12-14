import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareComponent } from "../physical-joint-targets/prepareComponent";

/*
 * Independent twist coordinate of one admitted joint rotation.
 */
export function prepareAngle(
  axis: IAutoMoviePhysicalJointAxis,
): (rotation: IAutoMovieRigidTransform["rotation"]) => number {
  const read: (v: IAutoMovieVector3) => number = prepareComponent(axis.axis);
  return (rotation) => {
    const sign: number = rotation.w < 0 ? -1 : 1;
    return 2 * Math.atan2(read(rotation) * sign, Math.abs(rotation.w));
  };
}
