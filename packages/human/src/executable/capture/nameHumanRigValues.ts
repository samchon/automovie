import type { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieRigPose } from "@automovie/interface";

/** Name the coordinates of values that were read by number. */
export function nameHumanRigValues(
  { coordinates }: Pick<AutoMovieGeometryRigPoseOperations.INumberedRig, "coordinates">,
  values: readonly (readonly [coordinate: number, value: number])[],
): readonly IAutoMovieRigPose.IValue[] {
  return values.map(([number, value]): IAutoMovieRigPose.IValue => {
    const { of, axis } = coordinates[number]!;
    return { coordinate: { of, ...(axis !== null && { axis }) }, value };
  });
}
