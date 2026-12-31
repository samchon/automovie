import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieRigCoordinate, IAutoMovieRigPose } from "@automovie/interface";

/** Bring values back to what the rig admits of them together. The rig has all of their names. */
export function holdHumanRigValues(
  rig: AutoMovieGeometryRigPoseOperations.INumberedRig,
  values: readonly IAutoMovieRigPose.IValue[],
  numberOf: (name: IAutoMovieRigCoordinate) => number = AutoMovieGeometryRigPoseOperations.prepareRigNumbers(rig.coordinates),
): readonly IAutoMovieRigPose.IValue[] {
  const settled: Float64Array = AutoMovieGeometryRigPoseOperations.settleRigValues(rig, { values }, numberOf);
  return values.map(({ coordinate }) => ({ coordinate, value: settled[numberOf(coordinate)]! }));
}
