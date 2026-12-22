import type { IGeneralJerkBlock } from "./IGeneralJerkBlock";
import type { IGeneralJerkMove } from "./IGeneralJerkMove";
import type { ITimed } from "./ITimed";
import type { ITimingFailure } from "./ITimingFailure";
import { liftRestToRestGeneralJerkMove } from "./liftRestToRestGeneralJerkMove";
import { resolveGeneralJerkLimits } from "./resolveGeneralJerkLimits";
import { solveRuckigStep1 } from "./solveRuckigStep1";

/**
 * Compute Step 1 minimum duration and blocked intervals for a single DOF.
 *
 * Adapted from pantor/ruckig@14c9814ff0 src/ruckig/position_third_step1.cpp
 * and include/ruckig/block.hpp (MIT).
 */
export function prepareGeneralJerkBlock(
  move: IGeneralJerkMove,
): ITimed<IGeneralJerkBlock> | ITimingFailure {
  const limits = resolveGeneralJerkLimits(move);
  if (!limits) return { success: false, type: "input", index: 0 };

  const fast = liftRestToRestGeneralJerkMove(move);
  if (fast) return { success: true, value: { minimum: fast.duration, profile: fast } };

  const block = solveRuckigStep1(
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
  if (!block) return { success: false, type: "uncertain", index: 0 };
  return { success: true, value: block };
}
