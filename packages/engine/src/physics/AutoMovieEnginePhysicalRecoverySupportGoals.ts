import type {
  IAutoMovieAdvancePhysicalBalance,
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieStepPlanner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";

/** Recovery support-goal operations. */
export namespace AutoMovieEnginePhysicalRecoverySupportGoals {
  /**
   * Prepare a body's balance and the limbs recovered, which read the original
   * declared world endpoints at a single clock. Accepted
   * recovery offsets translate the declaration; a fitted, unmet output never
   * becomes a new promise. A lifted swing follows its drive's path when given
   * (`IAutoMovieAdvancePhysicalBalance.IResult.swing`): the clearance its
   * stance can carry and its lowest point's hang, so the joints' reference and
   * the drive share one path; else the policy's clearance.
   *
   * @param body The body's balance pattern and clearance, if it balances.
   * @param pattern The footfall pattern whose limbs are recovered.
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
    const { balance } = body;
    const limbs: readonly IRecovered[] = pattern.limbs.map(
      (limb: IAutoMovieFootfallPattern.ILimb): IRecovered => ({
        limb,
        owner: balance?.pattern.limbs.find(
          (candidate: IAutoMovieFootfallPattern.ILimb): boolean =>
            candidate.bone === limb.bone,
        ),
      }),
    );
    return (
      target: Pick<IAutoMoviePhysicalSimulationInput.ITarget, "segments">,
      state: IAutoMoviePhysicalRecoveryState | undefined,
      t: number,
      path?: IAutoMovieAdvancePhysicalBalance.IResultSwing,
    ): Record<string, IAutoMovieVector3> => {
    // The second lifted swing, which follows its own path
    // (`physicalBalanceSwing`).
    const second: IAutoMovieStepPlanner.IStep | undefined =
      AutoMovieEnginePhysics.physicalRecoverySwing(state).filter(
        (step: IAutoMovieStepPlanner.IStep): boolean =>
          !state?.seating?.[step.bone],
      )[1];
    return Object.fromEntries(
      limbs.map(
        ({ limb, owner }: IRecovered): [string, IAutoMovieVector3] => {
          const point: IAutoMovieVector3 = AutoMovieEnginePhysics.physicalSupportPoint(
            target.segments[limb.bone]!,
            limb.localPoint,
          );
          // A limb keeps its planted goal until it lifts.
          const swing: IAutoMovieStepPlanner.IStep | undefined =
            AutoMovieEnginePhysics.physicalRecoveryLimbSwing(state, limb.bone);
          const own:
            | IAutoMovieAdvancePhysicalBalance.IResultSwingPair
            | undefined =
            second?.bone === limb.bone ? path?.pair : path;
          if (swing && !state?.seating?.[limb.bone] && owner && balance) {
            const original: IAutoMovieVector3 = AutoMovieEnginePhysics.physicalSupportPoint(
              target.segments[owner.bone]!,
              owner.localPoint,
            );
            const moved: IAutoMovieVector3 = AutoMovieEnginePhysics.samplePhysicalRecoveryGoal({
              swing,
              point: original,
              velocity: { x: 0, y: 0, z: 0 },
              height: own?.height ?? balance.height,
              seconds: t,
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
    };
  }

  /** A recovered limb and the balance's limb at its endpoint, if any. */
  interface IRecovered {
    limb: IAutoMovieFootfallPattern.ILimb;
    owner: IAutoMovieFootfallPattern.ILimb | undefined;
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
