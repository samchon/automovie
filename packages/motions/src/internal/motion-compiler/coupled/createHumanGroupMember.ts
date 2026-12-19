import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieFlexedCeiling,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareReadHumanJacobian } from "../../arm-trajectory/kinematics/prepareReadHumanJacobian";
import { prepareHumanFitVariablesVector } from "../../body-fit/variables/prepareHumanFitVariablesVector";
import { prepareHumanFitVariablesWritten } from "../../body-fit/variables/prepareHumanFitVariablesWritten";
import { prepareAssembleSelectedHumanPosture } from "../../body-kinematics/prepareAssembleSelectedHumanPosture";
import { prepareHumanJointRom } from "../../body-kinematics/prepareHumanJointRom";
import type { IMotionGroupMember } from "./IMotionGroupMember";

/**
 * Let a group solve move chosen variables of a human body.
 *
 * Its links are the body's bones. The body's own joint ranges bound the
 * variables, so a body narrowed by `jointLimits` is bounded by those. A range
 * that couples a joint's angles, such as a shoulder's swing and twist or a hip
 * whose ceilings rise with flexion, is measured by Core's own overshoot.
 *
 * The Jacobian's columns are Pinocchio's geometric ones
 * (`prepareReadHumanJacobian`).
 *
 * @param body The performer's body.
 * @param posture What the other joints keep, with every limb written as angles.
 * @param variables What the solve moves.
 * @returns The member, its start and the reader of the posture at its values.
 */
export function createHumanGroupMember(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
): IHumanGroupMember {
  const units: readonly number[] = variables.map(
    ({ kind }: IAutoMovieMotionHumanJacobian.IVariable): number =>
      kind === "place" ? 1 : RADIAN,
  );
  const jacobian: ReturnType<typeof prepareReadHumanJacobian> =
    prepareReadHumanJacobian(body, variables);
  const assemble: ReturnType<typeof prepareAssembleSelectedHumanPosture> =
    prepareAssembleSelectedHumanPosture(body, body.skeleton.bones);
  const rom: ReturnType<typeof prepareHumanJointRom> =
    prepareHumanJointRom(body);
  const written: ReturnType<typeof prepareHumanFitVariablesWritten> =
    prepareHumanFitVariablesWritten(variables, posture);
  function write(values: readonly number[]): IAutoMovieMotionHumanPosture {
    return written(
      Float64Array.from(
        values,
        (value: number, i: number): number => value / units[i]!,
      ),
    );
  }
  const constraints: ReadonlyMap<
    AutoMovieHumanoidBone,
    IAutoMovieJointConstraint | null
  > = new Map(
    variables.flatMap(
      (
        variable: IAutoMovieMotionHumanJacobian.IVariable,
      ): [AutoMovieHumanoidBone, IAutoMovieJointConstraint | null][] =>
        variable.kind === "angle"
          ? [
              [
                variable.bone,
                AutoMovieCoreKinematics.getConstraint(
                  variable.bone,
                  body.bones[AutoMovieCoreBoneIndex[variable.bone]]!
                    .constraint ?? null,
                ),
              ],
            ]
          : [],
    ),
  );
  const boxes: readonly IAutoMovieAngleRange[] = variables.map(
    (variable: IAutoMovieMotionHumanJacobian.IVariable): IAutoMovieAngleRange =>
      variable.kind === "angle"
        ? readBox(constraints.get(variable.bone)!, AXES[variable.axis])
        : FREE,
  );
  return {
    start: [
      ...prepareHumanFitVariablesVector(variables)(posture),
    ].map((value: number, i: number): number => value * units[i]!),
    write,
    member: {
      low: boxes.map(
        ({ min }: IAutoMovieAngleRange, i: number): number => min * units[i]!,
      ),
      high: boxes.map(
        ({ max }: IAutoMovieAngleRange, i: number): number => max * units[i]!,
      ),
      ranges: [...constraints].flatMap(
        ([bone, constraint]): IMotionGroupMember.IRange[] => {
          if (constraint === null || !couples(constraint)) return [];
          const overshoot: ReturnType<typeof rom> = rom(bone);
          return [
            {
              path: `joints.${bone}`,
              reads: variables.flatMap(
                (
                  variable: IAutoMovieMotionHumanJacobian.IVariable,
                  i: number,
                ): number[] =>
                  variable.kind === "angle" && variable.bone === bone
                    ? [i]
                    : [],
              ),
              overshoot: (values: readonly number[]): number =>
                overshoot(write(values).joints[bone]!) * RADIAN,
            },
          ];
        },
      ),
      place: (values: readonly number[]): IMotionGroupMember.IPlacement => {
        const at: IAutoMovieMotionHumanPosture = write(values);
        const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
          assemble(at).pose,
        );
        let motions:
          | readonly IAutoMovieMotionHumanJacobian.IMotion[]
          | undefined;
        return {
          frame: (link: string): IAutoMovieRigidTransform => {
            const { worldPosition, worldRotation }: IAutoMovieResolvedBone =
              bones[AutoMovieCoreBoneIndex[link as AutoMovieHumanoidBone]]!;
            return { position: worldPosition, rotation: worldRotation };
          },
          twists: (
            link: string,
          ): readonly (IMotionGroupMember.ITwist | null)[] => {
            motions ??= jacobian.read(at, bones).motions;
            return motions.map(
              (
                {
                  angular,
                  linear,
                  moves,
                }: IAutoMovieMotionHumanJacobian.IMotion,
                i: number,
              ): IMotionGroupMember.ITwist | null =>
                moves === null ||
                moves.includes(link as AutoMovieHumanoidBone)
                  ? {
                      angular: AutoMovieCoreVector3.scale(angular, 1 / units[i]!),
                      linear: AutoMovieCoreVector3.scale(linear, 1 / units[i]!),
                    }
                  : null,
            );
          },
        };
      },
    },
  };
}

/** The widest interval an angle takes, degrees, whatever the joint's others. */
function readBox(
  constraint: IAutoMovieJointConstraint | null,
  axis: (typeof AXES)[number],
): IAutoMovieAngleRange {
  // The range of a joint gated by swing and twist reads its rotation, not its
  // three angles.
  if (
    constraint === null ||
    (constraint.swingTwist !== undefined && constraint.swingTwist !== null)
  )
    return FREE;
  const own: IAutoMovieAngleRange | null = constraint[axis];
  if (own === null) return LOCKED;
  const flexed: IAutoMovieFlexedCeiling | null | undefined =
    axis === "abduction"
      ? constraint.abductionFlexed
      : axis === "twist"
        ? constraint.twistFlexed
        : null;
  return { min: own.min, max: Math.max(own.max, flexed?.max ?? own.max) };
}

/** Whether a joint's range reads several of its angles together. */
function couples({
  swingDeg,
  swingTwist,
  abductionFlexed,
  twistFlexed,
}: IAutoMovieJointConstraint): boolean {
  return [swingDeg, swingTwist, abductionFlexed, twistFlexed].some(
    (each): boolean => each !== undefined && each !== null,
  );
}

const AXES = ["flexion", "abduction", "twist"] as const;

const FREE: IAutoMovieAngleRange = { min: -Infinity, max: Infinity };

const LOCKED: IAutoMovieAngleRange = { min: 0, max: 0 };

/** Radians per degree. */
const RADIAN: number = Math.PI / 180;

/** A body that a group solve moves. */
interface IHumanGroupMember {
  /** What the solve moves. */
  readonly member: IMotionGroupMember;

  /** The posture's own values. */
  readonly start: readonly number[];

  /** The posture at the member's values. */
  write(values: readonly number[]): IAutoMovieMotionHumanPosture;
}
