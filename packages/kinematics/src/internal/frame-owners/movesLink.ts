import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** Whether a coordinate of a rig moves one of its links. A channel moves none. */
export function movesLink(
  { coordinates, links }: IAutoMovieResolvedRig,
  coordinate: number,
  link: number,
): boolean {
  const { link: own } = coordinates[coordinate]!;
  return own > 0 && own <= link && link <= links[own]!.last;
}
