import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** Give the range of a coordinate with its share of a value that several coordinates have together. */
export function coordinatePart(
  rig: IAutoMovieResolvedRig,
  coordinate: number,
  share: number,
): { readonly least: number; readonly most: number; readonly rest: number; readonly share: number } {
  const { least, most, rest } = rig.coordinates[coordinate]!;
  return { least, most, rest, share };
}
