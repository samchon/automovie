import type {
  IAutoMoviePlantingDetail,
  IAutoMoviePlantingLeaf,
} from "@automovie/interface";

import { deriveSeed } from "../counter-random/deriveSeed";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { SALT_LEAF_RANK } from "../planting-salts/SALT_LEAF_RANK";

/** The leaves a level keeps, and how much they grow to cover for the rest. */
export interface IKeptPlantingLeaves {
  /** Kept leaves, in the plant's order. */
  leaves: IAutoMoviePlantingLeaf[];

  /** Factor on each kept leaf's size. */
  growth: number;

  /** Drawn leaf area over the area of all the leaves. */
  cover: number;
}

/**
 * Keep the leaves whose rank falls under the level's share.
 *
 * A fixed rank per leaf makes a coarser level a subset of a finer one, and the
 * kept leaves grow to hold the covered area: ProcThreeTree (68fe2ed,
 * `src/lod.js` `grids`), which tunes the growth by hand. Here the area itself
 * gives it: areas go by the square of the growth.
 */
export function keepPlantingLeaves(
  all: readonly IAutoMoviePlantingLeaf[],
  detail: IAutoMoviePlantingDetail,
): IKeptPlantingLeaves {
  const leaves: IAutoMoviePlantingLeaf[] =
    detail.leafShare >= 1
      ? [...all]
      : all.filter((leaf: IAutoMoviePlantingLeaf): boolean => rank(leaf.id) < detail.leafShare);
  if (leaves.length === all.length) return { leaves, growth: 1, cover: 1 };
  if (leaves.length === 0) return { leaves, growth: 1, cover: 0 };
  const share: number = area(leaves) / area(all);
  const growth: number = Math.min(detail.maxLeafGrowth, Math.sqrt(1 / share));
  return { leaves, growth, cover: growth * growth * share };
}

/** Summed size of the leaves; all leaves of a plant share their proportions. */
function area(leaves: readonly IAutoMoviePlantingLeaf[]): number {
  let sum: number = 0;
  for (const leaf of leaves) sum += leaf.scale.x * leaf.scale.y;
  return sum;
}

/** A leaf's fixed place in [0, 1), from its id alone. */
function rank(id: string): number {
  // The leading 52 bits of the id's hash, which a number holds exactly.
  const key: number = Number.parseInt(deriveSeed("planting-leaf", id).slice(0, 13), 16);
  return seededValue(key, SALT_LEAF_RANK);
}
