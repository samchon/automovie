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
  return (rig.rig.loose ?? []).map((_, part) => {
    let cells: Uint32Array | null = null;
    return loose
      .filter((block) => block.part === part)
      .map((block) => {
        cells = block.cells ?? cells;
        return { block, cells };
      });
  });
}
