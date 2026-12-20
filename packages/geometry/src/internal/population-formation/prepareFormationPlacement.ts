import type {
  IAutoMovieFormationPlacement,
  IAutoMovieFormationReform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILocalFormationPoint } from "./ILocalFormationPoint";
import { assertFormationSlot } from "./assertFormationSlot";
import { blendLocalPoints } from "./blendLocalPoints";
import { localFormationPoint } from "./localFormationPoint";
import { prepareBlockPoint } from "./prepareBlockPoint";

export function prepareFormationPlacement(
  formation: IAutoMovieFormationPlacement,
  world: (point: ILocalFormationPoint) => IAutoMovieVector3,
): (
  slot: number,
  reform?: IAutoMovieFormationReform | null,
) => IAutoMovieVector3 {
  const block = formation.blocks !== undefined && formation.blocks.length !== 0
    ? prepareBlockPoint(formation, formation.blocks)
    : undefined;
  return (slot, reform = null): IAutoMovieVector3 => {
    assertFormationSlot(formation, slot);
    // Blocks place the slot in the design's frame before heading and terrain.
    const blocked = block?.(slot) ?? null;
    const origin: ILocalFormationPoint = blocked ?? localFormationPoint(
      formation,
      slot,
      reform?.fromLayout ?? formation.layout,
    );
    const point = reform === null || blocked !== null
      ? origin
      : blendLocalPoints(
          origin,
          localFormationPoint(formation, slot, reform.layout),
          reform.progress,
        );
    return world(point);
  };
}
