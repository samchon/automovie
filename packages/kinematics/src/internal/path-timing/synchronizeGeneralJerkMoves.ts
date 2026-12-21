import type { IGeneralJerkBlock } from "./IGeneralJerkBlock";
import type { IGeneralJerkMove } from "./IGeneralJerkMove";
import type { IGeneralJerkProfile } from "./IGeneralJerkProfile";
import type { ITimed } from "./ITimed";
import type { ITimingFailure } from "./ITimingFailure";
import { prepareGeneralJerkBlock } from "./prepareGeneralJerkBlock";
import { prepareGeneralJerkMove } from "./prepareGeneralJerkMove";

/**
 * Synchronize a group of independent third-order DOFs to the smallest common
 * unblocked duration `>= minimumDuration` across all DOFs' Step 1 blocks.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/block.hpp (MIT).
 */
export function synchronizeGeneralJerkMoves(
  moves: readonly IGeneralJerkMove[],
  minimumDuration = 0,
): ITimed<{ readonly duration: number; readonly profiles: readonly IGeneralJerkProfile[] }> | ITimingFailure {
  if (minimumDuration < 0) return { success: false, type: "input", index: -1 };
  if (moves.length === 0)
    return { success: true, value: { duration: minimumDuration, profiles: [] } };

  const blocks: IGeneralJerkBlock[] = [];
  let target = minimumDuration;
  for (let i = 0; i < moves.length; ++i) {
    const res = prepareGeneralJerkBlock(moves[i]!);
    if (!res.success) return { ...res, index: i };
    blocks.push(res.value);
    if (res.value.minimum > target) target = res.value.minimum;
  }

  // Advance target past any open blocked interval until every DOF admits it.
  // Each DOF has at most two blocked intervals, so at most 2 * N + 1 advances occur.
  const limit = 2 * blocks.length + 2;
  for (let pass = 0; pass < limit; ++pass) {
    let advanced = false;
    for (const block of blocks) {
      if (block.blockedA && block.blockedA.left < target && target < block.blockedA.right) {
        target = block.blockedA.right;
        advanced = true;
      } else if (block.blockedB && block.blockedB.left < target && target < block.blockedB.right) {
        target = block.blockedB.right;
        advanced = true;
      }
    }
    if (!advanced) break;
  }

  const profiles: IGeneralJerkProfile[] = [];
  for (let i = 0; i < moves.length; ++i) {
    const res = prepareGeneralJerkMove(moves[i]!, target);
    if (!res.success) return { ...res, index: i };
    profiles.push(res.value);
  }
  return { success: true, value: { duration: target, profiles } };
}
