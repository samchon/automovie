import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieStepPlanner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { physicalRecoveryLimbSwing } from "./internal/physicalRecoveryLimbSwing";
import { physicalRecoverySwing } from "./internal/physicalRecoverySwing";
import { physicalSupportPoint } from "./internal/physicalSupportPoint";
import { samplePhysicalRecoveryGoal } from "./internal/samplePhysicalRecoveryGoal";

/** Recovery support-goal operations. */
export namespace AutoMovieEnginePhysicalRecoverySupportGoals {
  /**
   * Recover original declared world endpoints at a single clock. Accepted
   * recovery offsets translate the declaration; a fitted, unmet output never
   * becomes a new promise. A lifted swing follows its drive's path when given
   * (`IAutoMovieAdvancePhysicalBalance.IResult.swing`): the clearance its
   * stance can carry and its lowest point's hang, so the joints' reference and
   * the drive share one path; else the policy's clearance.
   *
   * @param body The body's balance pattern and clearance, if it balances.
   * @param target The target's segment poses, world.
   * @param pattern The footfall pattern whose limbs are recovered.
   * @param state The recovery state; absent before any recovery.
   * @param seconds The clock, seconds.
   * @param path The drive's swing path; absent, the policy's clearance.
   * @returns Each limb's goal point by bone, world metres.
   */
  export function compute(
    body: IBody,
    target: Pick<IAutoMoviePhysicalSimulationInput.ITarget, "segments">,
    pattern: Pick<IAutoMovieFootfallPattern, "limbs">,
    state: IAutoMoviePhysicalRecoveryState | undefined,
    seconds: number,
    path?: IPath,
  ): Record<string, IAutoMovieVector3> {
    return computeRecoverySupportGoals(
      body,
      target,
      pattern,
      state,
      seconds,
      path,
    );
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

  /** One lifted swing's path: its clearance and its lowest point's hang. */
  export interface ISwingPath {
    /** The clearance its stance can carry, metres. */
    height: number;

    /** Its lowest point's hang below the planted goal, metres. */
    hang: number;
  }

  /** The drive's swing path, and a second lifted swing's own path. */
  export interface IPath extends ISwingPath {
    /** The second lifted swing's path, when two swings lift. */
    pair?: ISwingPath;
  }
}

function computeRecoverySupportGoals(
  body: AutoMovieEnginePhysicalRecoverySupportGoals.IBody,
  target: Pick<IAutoMoviePhysicalSimulationInput.ITarget, "segments">,
  pattern: Pick<IAutoMovieFootfallPattern, "limbs">,
  state: IAutoMoviePhysicalRecoveryState | undefined,
  seconds: number,
  path?: AutoMovieEnginePhysicalRecoverySupportGoals.IPath,
): Record<string, IAutoMovieVector3> {
  return Object.fromEntries(
    pattern.limbs.map(
      (
        limb: IAutoMovieFootfallPattern["limbs"][number],
      ): [string, IAutoMovieVector3] => {
        const point: IAutoMovieVector3 = physicalSupportPoint(
          target.segments[limb.bone]!,
          limb.localPoint,
        );
        const owner: IAutoMovieFootfallPattern["limbs"][number] | undefined =
          body.balance?.pattern.limbs.find(
            (candidate: IAutoMovieFootfallPattern["limbs"][number]): boolean =>
              candidate.bone === limb.bone,
          );
        // A limb keeps its planted goal until it lifts; a second lifted swing
        // follows its own path (`physicalBalanceSwing`).
        const swing: IAutoMovieStepPlanner.IStep | undefined =
          physicalRecoveryLimbSwing(state, limb.bone);
        const own:
          | AutoMovieEnginePhysicalRecoverySupportGoals.ISwingPath
          | undefined =
          physicalRecoverySwing(state).filter(
            (step: IAutoMovieStepPlanner.IStep): boolean =>
              !state?.seating?.[step.bone],
          )[1]?.bone === limb.bone
            ? path?.pair
            : path;
        if (swing && !state?.seating?.[limb.bone] && owner && body.balance) {
          const original: IAutoMovieVector3 = physicalSupportPoint(
            target.segments[owner.bone]!,
            owner.localPoint,
          );
          const moved: IAutoMovieVector3 = samplePhysicalRecoveryGoal({
            swing,
            point: original,
            velocity: { x: 0, y: 0, z: 0 },
            height: own?.height ?? body.balance.height,
            seconds,
          }).point;
          return [
            limb.bone,
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.add(
                point,
                AutoMovieEngineVector3.subtract(moved, original),
              ),
              {
                x: 0,
                y: own?.hang ?? 0,
                z: 0,
              },
            ),
          ];
        }
        return [
          limb.bone,
          AutoMovieEngineVector3.add(
            point,
            state?.offsets[limb.bone] ?? { x: 0, y: 0, z: 0 },
          ),
        ];
      },
    ),
  );
}
