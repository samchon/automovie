import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { garmentGroupBodies } from "./garmentGroupBodies";

/** Strip private chart ports from nested group bodies and keep other authored fields in order. */
export function normalizeGroup(entry: IAutoMovieGarmentDeclaration.IGroup): IAutoMovieGarmentDeclaration.IGroup {
  const stitch = ({ ports, groups, ...body }: IAutoMovieGarmentDeclaration.IGroupBody): IAutoMovieGarmentDeclaration.IGroupBody =>
    groups === undefined ? body : { ...body, groups: groups.map(normalizeGroup) };
  return {
    ...entry,
    ...Object.fromEntries(
      garmentGroupBodies(entry).map(([key, body]) => [key, body && stitch(body)]),
    ),
    sections: entry.sections?.map(({ count, each }) => ({
      count,
      each: each.map(stitch),
    })),
    cycle: entry.cycle?.map(stitch),
  };
}
