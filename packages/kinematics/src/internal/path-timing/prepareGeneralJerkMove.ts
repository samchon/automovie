import type { IGeneralJerkBlock } from "./IGeneralJerkBlock";
import type { IGeneralJerkMove } from "./IGeneralJerkMove";
import type { IGeneralJerkProfile } from "./IGeneralJerkProfile";
import type { ITimed } from "./ITimed";
import type { ITimingFailure } from "./ITimingFailure";
import { prepareJerkMove } from "./prepareJerkMove";
import { checkProfile, createProfileDraft, snapshotProfile } from "./ruckigProfile";
import { solveRuckigStep1 } from "./ruckigStep1";
import { solveRuckigStep2 } from "./ruckigStep2";

/**
 * General non-zero boundary velocity/acceleration jerk-limited trajectory
 * planning and multi-DOF time synchronization.
 *
 * Adapted from pantor/ruckig@14c9814ff0 src/ruckig/position_third_step1.cpp,
 * src/ruckig/position_third_step2.cpp, and include/ruckig/block.hpp (MIT).
 * Preserves a zero-overhead rest-to-rest fast path via {@link prepareJerkMove}.
 */

function resolveLimits(move: IGeneralJerkMove): {
  vMax: number;
  vMin: number;
  aMax: number;
  aMin: number;
  jMax: number;
} | null {
  const vMax = move.maxVelocity;
  const vMin = move.minVelocity ?? -vMax;
  const aMax = move.maxAcceleration;
  const aMin = move.minAcceleration ?? -aMax;
  const jMax = move.maxJerk;
  if (vMax <= 0 || vMin >= 0 || aMax <= 0 || aMin >= 0 || jMax <= 0) return null;
  if (
    move.fromVelocity < vMin ||
    move.fromVelocity > vMax ||
    move.toVelocity < vMin ||
    move.toVelocity > vMax ||
    move.fromAcceleration < aMin ||
    move.fromAcceleration > aMax ||
    move.toAcceleration < aMin ||
    move.toAcceleration > aMax
  ) {
    return null;
  }
  return { vMax, vMin, aMax, aMin, jMax };
}

function isSymmetricRestToRest(move: IGeneralJerkMove): boolean {
  return (
    move.fromVelocity === 0 &&
    move.toVelocity === 0 &&
    move.fromAcceleration === 0 &&
    move.toAcceleration === 0 &&
    (move.minVelocity === undefined || move.minVelocity === -move.maxVelocity) &&
    (move.minAcceleration === undefined || move.minAcceleration === -move.maxAcceleration)
  );
}

function liftRestToRest(
  move: IGeneralJerkMove,
  duration?: number,
): IGeneralJerkProfile | null {
  const simple = prepareJerkMove(
    {
      from: move.from,
      to: move.to,
      rate: move.maxVelocity,
      acceleration: move.maxAcceleration,
      jerk: move.maxJerk,
    },
    duration,
  );
  if (!simple.success) return null;
  const { from, to, ramp, plateau, cruise, jerk } = simple.value;
  const draft = createProfileDraft(from, 0, 0, to, 0, 0);
  draft.t[0] = ramp;
  draft.t[1] = plateau;
  draft.t[2] = ramp;
  draft.t[3] = cruise;
  draft.t[4] = ramp;
  draft.t[5] = plateau;
  draft.t[6] = ramp;
  const ok = checkProfile(
    draft,
    "UDDU",
    "NONE",
    jerk,
    move.maxVelocity,
    -move.maxVelocity,
    move.maxAcceleration,
    -move.maxAcceleration,
  );
  return ok ? snapshotProfile(draft) : null;
}

function isBlockedIn(block: IGeneralJerkBlock, duration: number): boolean {
  if (duration < block.minimum) return true;
  if (block.blockedA && block.blockedA.left < duration && duration < block.blockedA.right) return true;
  if (block.blockedB && block.blockedB.left < duration && duration < block.blockedB.right) return true;
  return false;
}

/** Compute Step 1 minimum duration and blocked intervals for a single DOF. */
export function prepareGeneralJerkBlock(
  move: IGeneralJerkMove,
): ITimed<IGeneralJerkBlock> | ITimingFailure {
  const limits = resolveLimits(move);
  if (!limits) return { success: false, type: "input", index: 0 };

  if (isSymmetricRestToRest(move)) {
    const fast = liftRestToRest(move);
    if (fast) return { success: true, value: { minimum: fast.duration, profile: fast } };
  }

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

/**
 * Plan a third-order trajectory for a single DOF with arbitrary boundary
 * velocity and acceleration. Uses Step 1 when `duration` is omitted and Step 2
 * when synchronized to an explicit `duration`.
 */
export function prepareGeneralJerkMove(
  move: IGeneralJerkMove,
  duration?: number,
): ITimed<IGeneralJerkProfile> | ITimingFailure {
  const limits = resolveLimits(move);
  if (!limits || (duration !== undefined && duration < 0))
    return { success: false, type: "input", index: 0 };

  if (isSymmetricRestToRest(move)) {
    const fast = liftRestToRest(move, duration);
    if (fast) return { success: true, value: fast };
  }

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

/**
 * Synchronize a group of independent third-order DOFs to the smallest common
 * unblocked duration `>= minimumDuration` across all DOFs' Step 1 blocks.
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
