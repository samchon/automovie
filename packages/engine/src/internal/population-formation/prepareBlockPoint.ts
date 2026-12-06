import type { IAutoMovieFormationPlacement } from "@automovie/interface";

import type { ILocalFormationPoint } from "./ILocalFormationPoint";
import { localFormationPoint } from "./localFormationPoint";

/**
 * A slot's point in a design laid in blocks: its block's own point by the
 * block's layout (and the block's seed, the design's when absent), turned by
 * the block's facing as the design's facing turns a point, and moved by its
 * offset. A slot beyond the blocks' counts takes the last block's place in
 * order, which the slot range check already rules out.
 */
export function prepareBlockPoint(
  formation: IAutoMovieFormationPlacement,
  blocks: NonNullable<IAutoMovieFormationPlacement["blocks"]>,
): (slot: number) => ILocalFormationPoint {
  const rows = blocks.map((block) => {
    const local = {
      ...formation,
      count: block.count,
      seed: block.seed ?? formation.seed,
    };
    const radians = ((block.facing ?? 0) * Math.PI) / 180;
    const cosine = Math.cos(radians);
    const sine = Math.sin(radians);
    const lateral = block.offset?.lateral ?? 0;
    const depth = block.offset?.depth ?? 0;
    const layout = block.layout;
    return {
      count: block.count,
      read: (within: number): ILocalFormationPoint => {
        const own = localFormationPoint(local, within, layout);
        return {
          x: lateral + own.x * cosine + own.z * sine,
          z: depth - own.x * sine + own.z * cosine,
        };
      },
    };
  });
  return (slot) => {
    let within = slot;
    let at = 0;
    while (at + 1 < rows.length && within >= rows[at]!.count) {
      within -= rows[at]!.count;
      ++at;
    }
    return rows[at]!.read(within);
  };
}
