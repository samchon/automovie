import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";

/**
 * The bend branch a request takes: the asked one, clamped to those it has.
 */
export function branchOf(
  at: IPrepareHingedChainSourcePrepared,
  branch: number,
): number {
  return Math.min(Math.max(0, Math.round(branch)), at.branches.length - 1);
}
