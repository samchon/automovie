import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";

import { local as humanFormationLocal } from "./local";

/**
 * A block's rear rank: the greatest rank its slots stand in.
 * Parameter formation: The formation.
 * Parameter block: The block, from 0.
 * Returns: The rank, 0 for a block of one rank.
 */
export function rear(
  formation: IAutoMovieMotionHumanFormation,
  block: number,
): number {
  let first: number = 0;
  for (let b: number = 0; b < block; ++b) first += formation.blocks[b]!.count;
  let last: number = 0;
  for (let k: number = 0; k < formation.blocks[block]!.count; ++k)
    last = Math.max(last, humanFormationLocal(formation, first + k).rank);
  return last;
}
