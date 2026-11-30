import {
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieMotionChain,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { authoredHumanTrunkPose } from "../../posture/internal/authoredHumanTrunkPose";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

/*
 * A run of a body's bones as the engine's chain solver reads it
 * (`AutoMovieEngineMotionChain`): each link's rest placement, clinical axes and
 * range of motion, read once from the rig, and each posture's articulations and
 * the root link's parent frame, read per posture.
 *
 * A link's articulation is the joint's clinical angles through the rig's merged
 * axes and the humanoid rest frame (`jointToQuaternion`), the rotation the
 * forward kinematics composes after the bone's rest rotation, so a solved
 * rotation is written back as the same clinical angles
 * (`decomposeJointRotation`, read on the joint's range). Each link's limit is
 * the joint's range made rest-relative by the same frame, so the solver holds
 * exactly the range the posture resolver clamps by.
 *
 * A posture whose limb goals move a link (an arm chain under a reach goal) is
 * read through the limb fit, and the written posture holds that limb by its
 * fitted angles instead of the goal, since the chain now sets its joints. Any
 * other posture is read by forward kinematics of its set joints alone.
 */
export namespace motionHumanChain {
  /*
   * A chain read from the rig once.
   */
  export interface IPrepared {
    /*
     * The bones, root to tip.
     */
    bones: readonly AutoMovieHumanoidBone[];

    /*
     * The links the engine solves, one per bone.
     */
    links: readonly IAutoMovieMotionChain.ILink[];

    /*
     * The root bone's parent, or null for a chain rooted at the rig's root.
     */
    parent: AutoMovieHumanoidBone | null;

    /*
     * The limbs whose goals move a link.
     */
    limbs: readonly AutoMovieHumanLimb[];

    /*
     * The bones each posture reads: the chain and its parent.
     */
    requested: ReadonlySet<AutoMovieHumanoidBone>;
  }

  /*
   * A chain placed on a posture.
   */
  export interface IPlaced {
    /*
     * Each link's articulation, root to tip.
     */
    base: IAutoMovieQuaternion[];

    /*
     * The world frame of the root link's parent.
     */
    parent: IAutoMovieRigidTransform;

    /*
     * The world frame of each link, root to tip, as the posture holds it.
     */
    frames: IAutoMovieRigidTransform[];

    /*
     * The pose read, whose fitted limb angles the write keeps.
     */
    pose: IAutoMoviePose;
  }

  /*
   * The bones from `root` down to `tip`, root first, each the parent of the
   * next, or null when `tip` does not descend from `root`.
   */
  export function between(
    body: IAutoMovieMotionHumanBody,
    root: AutoMovieHumanoidBone,
    tip: AutoMovieHumanoidBone,
  ): AutoMovieHumanoidBone[] | null {
    const out: AutoMovieHumanoidBone[] = [];
    let bone: AutoMovieHumanoidBone | null = tip;
    while (bone !== null) {
      out.unshift(bone);
      if (bone === root) return out;
      bone = body.bones.get(bone)?.parent ?? null;
    }
    return null;
  }

  /*
   * Read a chain's links from the rig: rest placements, merged axes and
   * rest-relative ranges.
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    bones: readonly AutoMovieHumanoidBone[],
  ): IPrepared {
    const links: IAutoMovieMotionChain.ILink[] = bones.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionChain.ILink => {
        const record: IAutoMovieBone = body.bones.get(bone)!;
        const axes: IAutoMovieJointAxes | undefined = axesOf(body, bone);
        return {
          link: bone,
          rest: {
            position: record.rest.translation,
            rotation: record.rest.rotation,
          },
          ...(axes === undefined ? {} : { axes }),
          limit: limitOf(bone, record),
        };
      },
    );
    const parent: AutoMovieHumanoidBone | null =
      body.bones.get(bones[0]!)?.parent ?? null;
    return {
      bones,
      links,
      parent,
      limbs: LIMBS.filter((limb: AutoMovieHumanLimb): boolean =>
        bones.some((bone: AutoMovieHumanoidBone): boolean =>
          descends(body, bone, LIMB_BONES[limb][0]),
        ),
      ),
      requested: new Set<AutoMovieHumanoidBone>([
        ...bones,
        ...(parent === null ? [] : [parent]),
      ]),
    };
  }

  /*
   * A chain's articulations and parent frame on a posture.
   */
  export function place(
    body: IAutoMovieMotionHumanBody,
    chain: IPrepared,
    posture: IAutoMovieMotionHumanPosture,
  ): IPlaced {
    const fitted: boolean = chain.limbs.some(
      (limb: AutoMovieHumanLimb): boolean => posture.limbs[limb] !== undefined,
    );
    const pose: IAutoMoviePose = fitted
      ? resolveHumanPosture.seeded(
          body,
          posture,
          undefined,
          {},
          undefined,
          chain.requested,
        ).pose
      : authoredHumanTrunkPose(body, posture, posture.joints);
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
      body,
      pose,
      undefined,
      chain.requested,
    );
    const records: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map(
      pose.joints.map(
        (
          joint: IAutoMovieJointPose,
        ): [AutoMovieHumanoidBone, IAutoMovieJointPose] => [joint.bone, joint],
      ),
    );
    const root: IAutoMovieResolvedBone | undefined =
      chain.parent === null ? undefined : bones.get(chain.parent);
    return {
      base: chain.bones.map(
        (bone: AutoMovieHumanoidBone): IAutoMovieQuaternion =>
          AutoMovieEngineKinematics.jointToQuaternion(
            records.get(bone) ?? REST_JOINT,
            axesOf(body, bone),
            frameOf(bone),
          ),
      ),
      parent:
        root === undefined
          ? {
              position: pose.root?.translation ?? { x: 0, y: 0, z: 0 },
              rotation: pose.root?.rotation ?? IDENTITY,
            }
          : { position: root.worldPosition, rotation: root.worldRotation },
      frames: chain.bones.map(
        (bone: AutoMovieHumanoidBone): IAutoMovieRigidTransform => {
          const read: IAutoMovieResolvedBone = bones.get(bone)!;
          return { position: read.worldPosition, rotation: read.worldRotation };
        },
      ),
      pose,
    };
  }

  /*
   * The posture with the chain's joints set to solved articulations, each
   * written as clinical angles read on its range. A limb whose goal moved a
   * link is kept at its fitted angles and loses its goal.
   */
  export function write(
    body: IAutoMovieMotionHumanBody,
    chain: IPrepared,
    posture: IAutoMovieMotionHumanPosture,
    placed: IPlaced,
    rotations: readonly IAutoMovieQuaternion[],
  ): IAutoMovieMotionHumanPosture {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    let limbs: IAutoMovieMotionHumanPosture["limbs"] = posture.limbs;
    for (const limb of chain.limbs) {
      if (posture.limbs[limb] === undefined) continue;
      if (limbs === posture.limbs) limbs = { ...posture.limbs };
      delete limbs[limb];
      for (const bone of LIMB_BONES[limb]) {
        const record: IAutoMovieJointPose | undefined = placed.pose.joints.find(
          (joint: IAutoMovieJointPose): boolean => joint.bone === bone,
        );
        if (record !== undefined)
          joints[bone] = [
            record.flexion ?? 0,
            record.abduction ?? 0,
            record.twist ?? 0,
          ];
      }
    }
    chain.bones.forEach((bone: AutoMovieHumanoidBone, i: number): void => {
      const record: IAutoMovieBone = body.bones.get(bone)!;
      const angles: IAutoMovieResolvedJointAngles =
        AutoMovieEngineKinematics.decomposeJointRotation(
        AutoMovieEngineQuaternion.normalize(rotations[i]!),
        axesOf(body, bone),
        frameOf(bone),
        {
          bone,
          constraint: AutoMovieEngineKinematics.getConstraint(
            bone,
            record.constraint,
          ),
        },
      );
      joints[bone] = [angles.flexion, angles.abduction, angles.twist];
    });
    return { ...posture, joints, limbs };
  }
}

/*
 * The limbs a goal moves, in a fixed order.
 */
const LIMBS: readonly AutoMovieHumanLimb[] = [
  "leftArm",
  "rightArm",
  "leftLeg",
  "rightLeg",
];

/*
 * The bones a limb's goal sets, from the limb's root.
 */
const LIMB_BONES: Readonly<
  Record<AutoMovieHumanLimb, readonly AutoMovieHumanoidBone[]>
> = {
  leftArm: ["leftUpperArm", "leftLowerArm", "leftHand"],
  rightArm: ["rightUpperArm", "rightLowerArm", "rightHand"],
  leftLeg: ["leftUpperLeg", "leftLowerLeg", "leftFoot"],
  rightLeg: ["rightUpperLeg", "rightLowerLeg", "rightFoot"],
};

/*
 * A joint at clinical zero.
 */
const REST_JOINT: Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist"> =
  { flexion: 0, abduction: 0, twist: 0 };

/*
 * The identity rotation.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * Whether `bone` is `ancestor` or lies below it.
 */
function descends(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
  ancestor: AutoMovieHumanoidBone,
): boolean {
  let at: AutoMovieHumanoidBone | null = bone;
  while (at !== null) {
    if (at === ancestor) return true;
    at = body.bones.get(at)?.parent ?? null;
  }
  return false;
}

/*
 * A bone's clinical axes as the body's forward kinematics merges them: its
 * own, else the humanoid table's.
 */
function axesOf(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): IAutoMovieJointAxes | undefined {
  return body.bones.get(bone)?.axes ?? body.poseResolution.jointAxes[bone];
}

/*
 * A bone's humanoid rest frame, which reads its angles as clinical.
 */
function frameOf(bone: AutoMovieHumanoidBone): IAutoMovieRestFrame | undefined {
  return AutoMovieEngineHumanoidRestFrame[bone];
}

/*
 * A bone's range as a chain link's limit: the clinical range made
 * rest-relative by its rest frame, or free for a joint with no range.
 */
function limitOf(
  bone: AutoMovieHumanoidBone,
  record: IAutoMovieBone,
): IAutoMovieMotionChain.ILink["limit"] {
  const clinical: IAutoMovieJointConstraint | null =
    AutoMovieEngineKinematics.getConstraint(bone, record.constraint);
  if (clinical === null) return { type: "free" };
  const frame: IAutoMovieRestFrame | undefined = frameOf(bone);
  return {
    type: "clinical",
    constraint:
      frame === undefined
        ? clinical
        : AutoMovieEngineKinematics.restRelativeConstraint(clinical, frame),
  };
}
