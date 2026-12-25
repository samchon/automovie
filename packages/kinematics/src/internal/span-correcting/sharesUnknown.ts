import type { IAutoMovieResolvedPart } from "@automovie/interface";

/** Whether two lists of unknowns have a root or a coordinate in common. */
export function sharesUnknown(
  ones: readonly IAutoMovieResolvedPart.IUnknown[],
  others: readonly IAutoMovieResolvedPart.IUnknown[],
): boolean {
  return ones.some((one) =>
    others.some(
      (other) =>
        one.body === other.body &&
        ((one.root && other.root) || one.coordinates.some((coordinate) => other.coordinates.includes(coordinate))),
    ),
  );
}
