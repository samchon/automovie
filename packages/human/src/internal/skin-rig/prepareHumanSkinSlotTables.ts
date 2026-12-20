import { AutoMovieGeometryText } from "@automovie/geometry";
import type { AutoMovieSkinJoint } from "@automovie/interface";

import type { IHumanSkinSlotTables } from "./IHumanSkinSlotTables";
import { swapSkinJointSide } from "./swapSkinJointSide";

/**
 * Precompute palette-indexed mirror slots and deterministic UTF-16 code-unit
 * name ranks once per skin palette so hot vertex loops avoid string
 * manipulation and per-vertex comparisons.
 */
export function prepareHumanSkinSlotTables(
  palette: readonly AutoMovieSkinJoint[],
  paletteIndex: ReadonlyMap<AutoMovieSkinJoint, number>,
  fallback: AutoMovieSkinJoint = "hips",
): IHumanSkinSlotTables {
  const count: number = palette.length;
  const mirrorSlot: Int32Array = new Int32Array(count);
  const order: number[] = new Array<number>(count);
  for (let i: number = 0; i < count; ++i) {
    const joint: AutoMovieSkinJoint = palette[i]!;
    const reflected: AutoMovieSkinJoint = swapSkinJointSide(joint);
    const mapped: number | undefined = paletteIndex.get(reflected);
    mirrorSlot[i] = mapped === undefined ? i : mapped;
    order[i] = i;
  }
  order.sort((a: number, b: number): number =>
    AutoMovieGeometryText.compareCodeUnits(palette[a]!, palette[b]!),
  );
  const nameRank: Int32Array = new Int32Array(count);
  for (let rank: number = 0; rank < count; ++rank)
    nameRank[order[rank]!] = rank;
  const fallbackSlot: number = paletteIndex.get(fallback) ?? 0;
  return { mirrorSlot, nameRank, fallbackSlot };
}
