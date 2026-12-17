import type {
  IAutoMovieAdvancePhysicalBalance,
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieStepPlanner,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalRecoverySupportGoals } from "../../physics/contact/AutoMovieCorePhysicalRecoverySupportGoals";
import { physicalRecoverySwing } from "../physical-recovery-steps/physicalRecoverySwing";
import { preparePhysicalRecoveryLimbSwing } from "../physical-recovery-steps/preparePhysicalRecoveryLimbSwing";
import { prepareSamplePhysicalRecoveryGoal } from "../physical-recovery-steps/prepareSamplePhysicalRecoveryGoal";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";
import { add, subtract } from "../vectors/vector3";
import type { IPhysicalRecoverySupportGoalsRecovered } from "./IPhysicalRecoverySupportGoalsRecovered";

export function preparePhysicalRecoverySupportGoalsCompute(
  body: AutoMovieCorePhysicalRecoverySupportGoals.IBody,
  pattern: Pick<IAutoMovieFootfallPattern, "limbs">,
): (
  target: Pick<IAutoMoviePhysicalSimulationInput.ITarget, "segments">,
  state: IAutoMoviePhysicalRecoveryState | undefined,
  t: number,
  path?: IAutoMovieAdvancePhysicalBalance.IResultSwing,
) => Record<string, IAutoMovieVector3> {
  const { balance } = body;
  const limbs: readonly IPhysicalRecoverySupportGoalsRecovered[] = pattern.limbs.map(
    (
      limb: IAutoMovieFootfallPattern.ILimb,
    ): IPhysicalRecoverySupportGoalsRecovered => {
      const owner = balance?.pattern.limbs.find(
        (candidate: IAutoMovieFootfallPattern.ILimb): boolean =>
          candidate.bone === limb.bone,
      );
      return {
        bone: limb.bone,
        point: preparePhysicalSupportPoint(limb.localPoint),
        ownerPoint: owner === undefined ? undefined : preparePhysicalSupportPoint(owner.localPoint),
        swingOf: preparePhysicalRecoveryLimbSwing(limb.bone),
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
    physicalRecoverySwing(state).filter(
      (step: IAutoMovieStepPlanner.IStep): boolean =>
        !state?.seating?.[step.bone],
    )[1];
    return Object.fromEntries(
    limbs.map(
      (
        { bone, point: pointOf, ownerPoint, swingOf }: IPhysicalRecoverySupportGoalsRecovered,
      ): [string, IAutoMovieVector3] => {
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
          const moved: IAutoMovieVector3 = prepareSamplePhysicalRecoveryGoal({
            swing,
            height: own?.height ?? balance.height,
          })({
            point: original,
            velocity: { x: 0, y: 0, z: 0 },
            time: t,
          }).point;
          return [
            bone,
            add(
              add(
                point,
                subtract(moved, original),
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
          add(
            point,
            state?.offsets[bone] ?? { x: 0, y: 0, z: 0 },
          ),
        ];
      },
    ),
  );
  };
}
