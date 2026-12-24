import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieRigCoordinate,
} from "@automovie/interface";

/**
 * Number of a named coordinate, or -1 when the rig has none of that name.
 *
 * A joint with one coordinate needs no axis. One with several is not found without it.
 */
export function findRigNumber(
  coordinates: readonly IAutoMovieResolvedCoordinate[],
  { of, axis }: IAutoMovieRigCoordinate,
): number {
  const found: number = coordinates.findIndex(
    (one) => one.of === of && (axis === undefined || one.axis === axis),
  );
  return axis === undefined && found >= 0 && coordinates[found + 1]?.of === of
    ? -1
    : found;
}
