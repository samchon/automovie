import type {
  IAutoMovieAdvancePhysicalBalance,
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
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
      (limb: IAutoMovieFootfallPattern.ILimb): IRecovered => {
        const owner = balance?.pattern.limbs.find(
          (candidate: IAutoMovieFootfallPattern.ILimb): boolean =>
            candidate.bone === limb.bone,
        );
        return {
          bone: limb.bone,
          point: AutoMovieEnginePhysics.preparePhysicalSupportPoint(limb.localPoint),
          ownerPoint: owner === undefined ? undefined : AutoMovieEnginePhysics.preparePhysicalSupportPoint(owner.localPoint),
          swingOf: AutoMovieEnginePhysics.preparePhysicalRecoveryLimbSwing(limb.bone),
        };
      },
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
        ({ bone, point: pointOf, ownerPoint, swingOf }: IRecovered): [string, IAutoMovieVector3] => {
          const pose: IAutoMovieRigidTransform = target.segments[bone]!;
          const point: IAutoMovieVector3 = pointOf(pose);
          // A limb keeps its planted goal until it lifts.
          const swing: IAutoMovieStepPlanner.IStep | undefined =
            swingOf(state);
          const own:
            | IAutoMovieAdvancePhysicalBalance.IResultSwingPair
            | undefined =
            second?.bone === bone ? path?.pair : path;
          if (swing && !state?.seating?.[bone] && ownerPoint && balance) {
            const original: IAutoMovieVector3 = ownerPoint(pose);
            const moved: IAutoMovieVector3 = AutoMovieEnginePhysics.prepareSamplePhysicalRecoveryGoal({
              swing,
              height: own?.height ?? balance.height,
            })({
              point: original,
              velocity: { x: 0, y: 0, z: 0 },
              time: t,
            }).point;
            return [
              bone,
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
            bone,
            AutoMovieEngineVector3.add(
              point,
              state?.offsets[bone] ?? { x: 0, y: 0, z: 0 },
            ),
          ];
        },
      ),
    );
    };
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

  /** A recovered limb and the balance's limb at its endpoint, if any. */
  interface IRecovered {
    bone: string;
    point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
    ownerPoint: ((pose: IAutoMovieRigidTransform) => IAutoMovieVector3) | undefined;
    swingOf: (state: IAutoMoviePhysicalRecoveryState | undefined) => IAutoMovieStepPlanner.IStep | undefined;
  }
}
