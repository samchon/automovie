import type { IGeneralJerkBlock } from "./IGeneralJerkBlock";
import type { IGeneralJerkMove } from "./IGeneralJerkMove";
import type { IGeneralJerkProfile } from "./IGeneralJerkProfile";
import type { ITimed } from "./ITimed";
import type { ITimingFailure } from "./ITimingFailure";
import { liftRestToRestGeneralJerkMove } from "./liftRestToRestGeneralJerkMove";
import { prepareGeneralJerkBlock } from "./prepareGeneralJerkBlock";
import { resolveGeneralJerkLimits } from "./resolveGeneralJerkLimits";
import { solveRuckigStep2 } from "./solveRuckigStep2";

function isBlockedIn(block: IGeneralJerkBlock, duration: number): boolean {
  if (duration < block.minimum) return true;
  if (block.blockedA && block.blockedA.left < duration && duration < block.blockedA.right) return true;
  if (block.blockedB && block.blockedB.left < duration && duration < block.blockedB.right) return true;
  return false;
}

/**
 * Plan a third-order trajectory for a single DOF with arbitrary boundary
 * velocity and acceleration. Uses Step 1 when `duration` is omitted and Step 2
 * when synchronized to an explicit `duration`.
 *
 * Adapted from pantor/ruckig@14c9814ff0 src/ruckig/position_third_step1.cpp,
 * src/ruckig/position_third_step2.cpp, and include/ruckig/block.hpp (MIT).
 */
export function prepareGeneralJerkMove(
  move: IGeneralJerkMove,
  duration?: number,
): ITimed<IGeneralJerkProfile> | ITimingFailure {
  const limits = resolveGeneralJerkLimits(move);
  if (!limits || (duration !== undefined && duration < 0))
    return { success: false, type: "input", index: 0 };

  const fast = liftRestToRestGeneralJerkMove(move, duration);
  if (fast) return { success: true, value: fast };

  const step1 = prepareGeneralJerkBlock(move);
  if (!step1.success) return step1;
  const block = step1.value;

  if (duration === undefined || duration === block.minimum)
    return { success: true, value: block.profile };
  if (isBlockedIn(block, duration))
    return { success: false, type: "timing", index: 0 };
  if (block.blockedA && duration === block.blockedA.right)
    return { success: true, value: block.blockedA.profile };
  if (block.blockedB && duration === block.blockedB.right)
    return { success: true, value: block.blockedB.profile };

  const synced = solveRuckigStep2(
    duration,
    move.from,
    move.fromVelocity,
    move.fromAcceleration,
    move.to,
    move.toVelocity,
    move.toAcceleration,
    limits.vMax,
    limits.vMin,
    limits.aMax,
    limits.aMin,
    limits.jMax,
  );
  if (!synced) return { success: false, type: "uncertain", index: 0 };
  return { success: true, value: synced };
}
