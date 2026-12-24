import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** A coordinate of a rig as text: its joint or channel, with the axis where the joint has several. */
export function nameCoordinate(
  { coordinates, links }: IAutoMovieResolvedRig,
  coordinate: number,
): string {
  const { of, axis, link } = coordinates[coordinate]!;
  return axis === null || links[link]!.count === 1 ? of : `${of}.${axis}`;
}
