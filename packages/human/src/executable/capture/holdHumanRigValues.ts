import { AutoMovieGeometryRigPoseOperations as RigPose } from "@automovie/geometry";
import type { IAutoMovieRigCoordinate, IAutoMovieRigPose } from "@automovie/interface";

/** Bring values back to what the rig admits of them together. The rig has all of their names. */
export function holdHumanRigValues(
  rig: RigPose.INumberedRig,
  values: readonly IAutoMovieRigPose.IValue[],
): readonly IAutoMovieRigPose.IValue[] {
  const numberOf: (name: IAutoMovieRigCoordinate) => number = RigPose.prepareRigNumbers(rig.coordinates);
  const settled: Float64Array = RigPose.settleRigValues(rig, { values }, numberOf);
  return values.map(({ coordinate }) => ({ coordinate, value: settled[numberOf(coordinate)]! }));
}
