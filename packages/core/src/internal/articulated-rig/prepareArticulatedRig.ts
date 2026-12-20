import type {
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
} from "@automovie/interface";

const prepareArticulatedRigBinding = SharedKinematics.prepareArticulatedRigBinding;
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
const prepareArticulatedRigReader = SharedKinematics.prepareArticulatedRigReader;

export function prepareArticulatedRig<Bone extends string>(
  rig: IAutoMovieArticulatedRig<Bone>,
): IAutoMovieArticulatedRigReader<Bone> {
  return prepareArticulatedRigReader(prepareArticulatedRigBinding(rig));
}
