import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** Name a coordinate as an author would: by its joint, with the axis where there are several. */
export function coordinateName(
  { coordinates, links }: IAutoMovieResolvedRig,
  number: number,
): string {
  const { of, axis, link } = coordinates[number]!;
  return axis === null || links[link]!.count === 1 ? of : `${of}.${axis}`;
}
