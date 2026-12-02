import {
  AutoMovieEngineKinematics,
  AutoMovieEngineKinematicsJointRotation,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../AutoMovieArchetypeQuadrupedSkeleton";
import type { QuadrupedPosePlan } from "./QuadrupedPosePlan";
import { QuadrupedScapula } from "./QuadrupedScapula";

/*
 * Prepare shared world-goal lowering for the quadruped rigid tree.
 * Parameter rig: The admitted tree used to prepare reader.
 * Parameter reader: That same tree's independently prepared generic FK reader.
 * Returns: A time-independent resolver; omitted limbs preview the axial goals
 * only.
 * For mismatched vocabulary, unknown/incomplete goals,
 * degenerate directions or inadmissible rigid root.
 */
export function QuadrupedPoseAngles(
  rig: IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone>,
  reader: IAutoMovieArticulatedRigReader<AutoMovieArchetypeQuadrupedBody.Bone>,
): QuadrupedPosePlan.Lowering {
  const nodes: Map<
    AutoMovieArchetypeQuadrupedBody.Bone,
    IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone>["bones"][number]
  > = new Map();
  // This posing path turns spherical joints only, on their own clinical axes.
  const axes: Map<AutoMovieArchetypeQuadrupedBody.Bone, IAutoMovieJointAxes> =
    new Map();
  for (const input of rig.bones) {
    const node: typeof input = structuredClone(input);
    node.rest.rotation = AutoMovieEngineQuaternion.normalize(
      node.rest.rotation,
    );
    if (node.joint.type !== "spherical")
      throw new RangeError(
        `Quadruped ${node.bone} poses a spherical joint, not ${node.joint.type}`,
      );
    axes.set(
      node.bone,
      AutoMovieEngineKinematics.normalizeJointAxes(
        node.joint.axes,
        `${rig.id}/${node.bone}.axes`,
      ),
    );
    nodes.set(node.bone, node);
  }
  const order: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
    ...reader.bones,
  ];
  if (
    nodes.size !== order.length ||
    order.some(
      (bone: AutoMovieArchetypeQuadrupedBody.Bone): boolean => !nodes.has(bone),
    )
  )
    throw new RangeError(
      "Quadruped pose lowering requires the reader's actual rig",
    );
  const whole: IAutoMovieArticulatedRigReader.IDemand = reader.demand();
  const axialNames: ReadonlySet<string> = new Set([
    "trunk",
    "hindquarters",
    "neck",
    "head",
    "tail",
    ...Object.values(QuadrupedScapula.BONES),
  ]);
  return resolve;

  /*
   * Resolve one current set without retaining caller inputs or previous output.
   */
  function resolve(
    root?: IAutoMovieTransform,
    limbs?: ReadonlyMap<
      AutoMovieArchetypeQuadrupedBody.Limb,
      readonly IAutoMovieVector3[]
    >,
    axial?: ReadonlyMap<QuadrupedPosePlan.Axial, QuadrupedPosePlan.Goal>,
  ): QuadrupedPosePlan.IState {
    const placed: readonly (IAutoMovieTransform | undefined)[] = whole.read(
      undefined,
      root,
    );
    const goals: Map<
      AutoMovieArchetypeQuadrupedBody.Bone,
      QuadrupedPosePlan.Goal
    > = new Map();
    for (const [bone, goal] of axial ?? []) {
      if (!axialNames.has(bone))
        throw new RangeError(`Unknown quadruped axial goal ${bone}`);
      goals.set(bone, structuredClone(goal));
    }
    if (limbs !== undefined) {
      if (limbs.size !== AutoMovieArchetypeQuadrupedBody.LIMBS.length)
        throw new RangeError("A quadruped pose requires all four solved limbs");
      for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
        const points: readonly IAutoMovieVector3[] | undefined =
          limbs.get(limb);
        if (points?.length !== 5)
          throw new RangeError(
            `A quadruped pose requires all five ${limb} joints`,
          );
        const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
          AutoMovieArchetypeQuadrupedBody.BONES[limb];
        for (let index: number = 0; index < chain.length; index++)
          goals.set(chain[index]!, {
            kind: "direction",
            direction: AutoMovieEngineVector3.subtract(
              points[index + 1]!,
              points[index]!,
            ),
          });
      }
    }
    const joints: QuadrupedPosePlan.Rotation[] = [];
    if (goals.size === 0) return { joints, frames: placed };
    const current: IAutoMovieQuaternion[] = [];
    const rootRotation: IAutoMovieQuaternion =
      root === undefined
        ? AutoMovieEngineQuaternion.identity()
        : AutoMovieEngineQuaternion.normalize(root.rotation);
    for (const bone of order) {
      const node: IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone>["bones"][number] =
        nodes.get(bone)!;
      const parent: IAutoMovieQuaternion =
        node.parent === null
          ? rootRotation
          : current[AutoMovieArchetypeQuadrupedSkeleton.INDEX[node.parent]]!;
      const carried: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        parent,
        node.rest.rotation,
      );
      const goal: QuadrupedPosePlan.Goal | undefined = goals.get(bone);
      if (goal === undefined) {
        current[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]] = carried;
        continue;
      }
      let desired: IAutoMovieQuaternion;
      if (goal.kind === "rotation") {
        const q: IAutoMovieQuaternion = goal.rotation;
        const length: number = Math.hypot(q.x, q.y, q.z, q.w);
        if (length <= 0)
          throw new RangeError(
            `Quadruped ${bone} needs a nonzero world rotation`,
          );
        desired = AutoMovieEngineQuaternion.normalize(q);
      } else if (goal.kind === "direction") {
        const unit: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          goal.direction,
        );
        if (AutoMovieEngineVector3.dot(unit, unit) <= 0)
          throw new RangeError(
            `Quadruped ${bone} needs a nonzero world direction`,
          );
        desired = AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineMath.rotationBetween(
            AutoMovieEngineQuaternion.rotateVector(carried, {
              x: 0,
              y: 1,
              z: 0,
            }),
            unit,
          ),
          carried,
        );
      } else {
        goal satisfies never;
        throw new RangeError(`Unknown quadruped ${bone} orientation goal`);
      }
      const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(node.rest.rotation),
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(parent),
          desired,
        ),
      );
      joints[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]] =
        AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
          local,
          axes.get(bone)!,
        );
      current[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]] = desired;
    }
    return { joints, frames: whole.read(joints, root) };
  }
}
