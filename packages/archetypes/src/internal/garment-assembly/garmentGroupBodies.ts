import type { IAutoMovieGarmentDeclaration as D } from "@automovie/interface";

/** Named contributions outside cycles and section rows. Leave all index and count data untouched. */
export function garmentGroupBodies(
  { count, index, first, extra, sections, cycle, ...conditions }: D.IGroup,
): [string, D.IGroupBody | undefined][] {
  return Object.entries(conditions);
}
