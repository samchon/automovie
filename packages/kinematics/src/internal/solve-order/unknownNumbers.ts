import type { IAutoMovieResolvedPart } from "@automovie/interface";

/**
 * Numbers of the unknowns of one body, the inverse of `listUnknowns`.
 *
 * @param roots The numbering, by `numberUnknowns`.
 */
export function unknownNumbers(
  roots: Int32Array,
  { body, root, coordinates }: IAutoMovieResolvedPart.IUnknown,
): readonly number[] {
  const first: number = roots[body]!;
  return [
    ...(root ? [first] : []),
    ...Array.from(coordinates, (coordinate: number): number => first + 1 + coordinate),
  ];
}
