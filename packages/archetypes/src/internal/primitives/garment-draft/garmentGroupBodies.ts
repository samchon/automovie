import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** List the indexed bodies of one counted garment group without changing its index fields. */
export function garmentGroupBodies(
  { count, index, first, extra, sections, cycle, ...conditions }: IAutoMovieGarmentDeclaration.IGroup,
): [string, IAutoMovieGarmentDeclaration.IGroupBody | undefined][] {
  return Object.entries(conditions);
}
