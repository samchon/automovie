import type { IAutoMovieStagedBody } from "@automovie/interface";

import type { ILooseSpan } from "./ILooseSpan";

/**
 * List the blocks of each loose part of a body in the order of time, by the number of the
 * part in the rig. A reading that jumps into the middle thus knows the cells there. Loose
 * joints move with the coordinates and have no block.
 */
export function spanLoose(
  { rig, loose }: IAutoMovieStagedBody,
): readonly (readonly ILooseSpan[])[] {
  const parts: ILooseSpan[][] = (rig.rig.loose ?? []).map(() => []);
  for (const block of loose) {
    const list: ILooseSpan[] | undefined = parts[block.part];
    if (list)
      list.push({ block, cells: block.cells ?? list.at(-1)?.cells ?? null });
  }
  return parts;
}
