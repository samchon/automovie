import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieRigCoordinate,
} from "@automovie/interface";

/**
 * Number of a named coordinate, or -1 when the rig has none of that name.
 *
 * A joint with one coordinate needs no axis. One with several is not found without it. It looks
 * through the whole rig, so whoever asks for more than one name takes `prepareRigNumbers`.
 */
export function findRigNumber(
  coordinates: readonly IAutoMovieResolvedCoordinate[],
  { of, axis }: IAutoMovieRigCoordinate,
): number {
  const count: number = coordinates.length;
  if (axis !== undefined) {
    for (let i: number = 0; i < count; ++i) {
      const coordinate: IAutoMovieResolvedCoordinate = coordinates[i]!;
      if (coordinate.of === of && coordinate.axis === axis) return i;
    }
    return -1;
  }
  for (let i: number = 0; i < count; ++i) {
    if (coordinates[i]!.of !== of) continue;
    return i + 1 < count && coordinates[i + 1]!.of === of ? -1 : i;
  }
  return -1;
}
