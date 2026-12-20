import type { IAutoMovieModelPublication } from "@automovie/interface";

export function environmentDimension(
  publication: IAutoMovieModelPublication, measurement: number | { readonly dimension: string },
): number {
  if (typeof measurement === "number") return measurement;
  const { dimension } = measurement;
  const { dimensions, provenance } = publication.model;
  const value = dimensions[dimension];
  if (value === undefined || provenance.units[dimension] !== "m")
    throw new RangeError("Missing length measurement " + dimension);
  return value;
}
