import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRigCoordinate,
} from "@automovie/interface";

/** The name of a coordinate in its rig. The axis is named only where the joint has several. */
export function nameRigCoordinate(
  rig: IAutoMovieResolvedRig,
  coordinate: number,
): IAutoMovieRigCoordinate {
  const { of, axis }: IAutoMovieResolvedCoordinate = rig.coordinates[coordinate]!;
  return axis === null || rig.coordinates.filter((one) => one.of === of).length === 1
    ? { of }
    : { of, axis };
}
