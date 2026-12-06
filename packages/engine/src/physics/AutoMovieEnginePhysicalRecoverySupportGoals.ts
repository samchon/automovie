import type {
  IAutoMovieAdvancePhysicalBalance,
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieVector3,
} from "@automovie/interface";
import { preparePhysicalRecoverySupportGoalsCompute } from "../internal/physical-push-recovery/preparePhysicalRecoverySupportGoalsCompute";

/** Recovery support-goal operations. */
export namespace AutoMovieEnginePhysicalRecoverySupportGoals {
  /**
   * Prepare a reader of each recovered limb's world goal point by bone.
   *
   * Goals are the declared endpoints moved by accepted recovery offsets; an
   * unmet fit never becomes a new goal. A lifted swing follows its drive's
   * path, its clearance and hang, when given, so the joints' reference and
   * the drive share one path; otherwise the policy's clearance.
   *
   * @param body The body's balance pattern and clearance, if it balances.
   * @param pattern The footfall pattern whose limbs are recovered.
   * @returns The reader of a target's world segment poses, the recovery
   *   state, the time and the drive's swing path.
   * @returns From the target's segment poses, world, the recovery state, absent
   *   before any recovery, the clock and the drive's swing path, absent for the
   *   policy's clearance, each limb's goal point by bone, world metres.
   */
  export function prepareCompute(
    body: AutoMovieEnginePhysicalRecoverySupportGoals.IBody,
    pattern: Pick<IAutoMovieFootfallPattern, "limbs">,
  ): (
    target: Pick<IAutoMoviePhysicalSimulationInput.ITarget, "segments">,
    state: IAutoMoviePhysicalRecoveryState | undefined,
    t: number,
    path?: IAutoMovieAdvancePhysicalBalance.IResultSwing,
  ) => Record<string, IAutoMovieVector3> {
    return preparePhysicalRecoverySupportGoalsCompute(body, pattern);
  }

  /** The body a recovery reads its balance from. */
  export interface IBody {
    /** The balance pattern and clearance; absent, no limb's goal moves. */
    readonly balance?: IBalance;
  }

  /** A balancing body's footfall pattern and swing clearance. */
  export interface IBalance {
    /** The pattern whose limbs balance the body. */
    readonly pattern: Pick<IAutoMovieFootfallPattern, "limbs">;

    /** The policy's swing clearance, metres. */
    readonly height: number;
  }
}
