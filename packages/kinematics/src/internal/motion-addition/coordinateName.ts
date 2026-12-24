import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/** The ids of a coordinate for a reader: of its body, of its joint or channel and of its axis. */
export function coordinateName(
  { bodies }: IAutoMovieResolvedStaging,
  body: number,
  coordinate: number,
): string {
  const { id, rig } = bodies[body]!;
  const { of, axis } = rig.coordinates[coordinate]!;
  return [id, of, ...(axis === null ? [] : [axis])].join(" ");
}
