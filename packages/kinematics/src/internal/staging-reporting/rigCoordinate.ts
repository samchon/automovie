import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigCoordinate,
} from "@automovie/interface";

/** A coordinate as its rig names it, with the axis where its joint has several. */
export function rigCoordinate(
  { coordinates, links }: IAutoMovieResolvedRig,
  coordinate: number,
): IAutoMovieRigCoordinate {
  const { of, axis, link } = coordinates[coordinate]!;
  return axis === null || links[link]!.count === 1 ? { of } : { of, axis };
}
