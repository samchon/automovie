import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/**
 * Numbers of the unknowns that a named coordinate stands for, all of a share. One whose
 * range is a single value is a number and is left out.
 *
 * @param roots The numbering, by `numberUnknowns`.
 */
export function coordinateUnknowns(
  { bodies }: IAutoMovieResolvedStaging,
  roots: Int32Array,
  { body, coordinates }: IAutoMovieResolvedCoordinateUse,
): readonly number[] {
  const { coordinates: all } = bodies[body]!.rig;
  return Array.from(coordinates)
    .filter((coordinate: number): boolean => all[coordinate]!.least !== all[coordinate]!.most)
    .map((coordinate: number): number => roots[body]! + 1 + coordinate);
}
