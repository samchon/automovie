import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { readJointRomConstraint } from "../joint-rom/readJointRomConstraint";
import { prepareDecomposeJointRotation } from "../pose-resolution/prepareDecomposeJointRotation";
import { prepareJointToQuaternion } from "../pose-resolution/prepareJointToQuaternion";
import { prepareResolvePose } from "../pose-resolution/prepareResolvePose";
import type { IAbsentBones } from "./IAbsentBones";

/**
 * Moves the rotation of absent bones into the bones below them at every key.
 *
 * Rotations multiply parent first in the rig's normalized space, so each
 * remaining bone keeps its source orientation.
 *
 * Follows "When the target model has few bones" in
 * `how_to_transform_human_pose.md` of `VRMC_vrm_animation-1.0`, vrm-c's
 * `vrm-specification` at 94e82dd346.
 */
export function foldAbsentBones(
  motion: IAutoMovieMotion,
  { absent, heirs }: IAbsentBones,
  source: IAutoMovieSkeleton,
  jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
): IAutoMovieMotion {
  if (absent.size === 0) return motion;
  const worlds: Map<AutoMovieHumanoidBone, IAutoMovieQuaternion> = new Map(
    prepareResolvePose(source)({
      skeleton: source.id,
      root: null,
      joints: [],
    }).map(
      ({ bone, worldRotation }: IAutoMovieResolvedBone): [
        AutoMovieHumanoidBone,
        IAutoMovieQuaternion,
      ] => [bone, worldRotation],
    ),
  );

  // Each absent bone and then each heir comes after its parent.
  const links: ILink[] = [...absent, ...heirs].map(
    (bone: AutoMovieHumanoidBone): ILink => {
      const record: IAutoMovieBone = source.bones.find(
        (entry: IAutoMovieBone): boolean => entry.bone === bone,
      )!;
      const world: IAutoMovieQuaternion = worlds.get(bone)!;
      return {
        bone,
        parent: record.parent,
        world,
        inverse: AutoMovieCoreQuaternion.inverse(world),
        compose: prepareJointToQuaternion(jointAxes[bone], restFrames[bone]),
        decompose: absent.has(bone)
          ? null
          : prepareDecomposeJointRotation(jointAxes[bone], restFrames[bone], {
              bone,
              constraint: readJointRomConstraint(bone, record.constraint),
            }),
      };
    },
  );

  function fold(joints: readonly IAutoMovieJointPose[]): IAutoMovieJointPose[] {
    const turns: Map<AutoMovieHumanoidBone, IAutoMovieQuaternion> = new Map();
    const folded: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map();
    for (const { bone, parent, world, inverse, compose, decompose } of links) {
      const joint: IAutoMovieJointPose | undefined = joints.find(
        (entry: IAutoMovieJointPose): boolean => entry.bone === bone,
      );
      const above: IAutoMovieQuaternion | undefined =
        parent === null ? undefined : turns.get(parent);
      const own: IAutoMovieQuaternion =
        joint === undefined
          ? AutoMovieCoreQuaternion.identity()
          : AutoMovieCoreQuaternion.multiply(
              AutoMovieCoreQuaternion.multiply(world, compose(joint)),
              inverse,
            );
      const turn: IAutoMovieQuaternion =
        above === undefined
          ? own
          : AutoMovieCoreQuaternion.multiply(above, own);
      if (decompose === null) turns.set(bone, turn);
      else
        folded.set(bone, {
          bone,
          ...decompose(
            AutoMovieCoreQuaternion.multiply(
              AutoMovieCoreQuaternion.multiply(inverse, turn),
              world,
            ),
          ),
        });
    }
    const kept: IAutoMovieJointPose[] = joints
      .filter(({ bone }: IAutoMovieJointPose): boolean => !absent.has(bone))
      .map((joint: IAutoMovieJointPose): IAutoMovieJointPose => {
        const replaced: IAutoMovieJointPose | undefined = folded.get(
          joint.bone,
        );
        if (replaced === undefined) return joint;
        folded.delete(joint.bone);
        return replaced;
      });
    return [...kept, ...folded.values()];
  }

  return {
    ...motion,
    keyframes: motion.keyframes.map(
      (keyframe: IAutoMovieKeyframe): IAutoMovieKeyframe => ({
        ...keyframe,
        pose: { ...keyframe.pose, joints: fold(keyframe.pose.joints) },
      }),
    ),
  };
}

interface ILink {
  bone: AutoMovieHumanoidBone;
  parent: AutoMovieHumanoidBone | null;
  world: IAutoMovieQuaternion;
  inverse: IAutoMovieQuaternion;
  compose: ReturnType<typeof prepareJointToQuaternion>;

  /** Null for an absent bone. */
  decompose:
    | ((rotation: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles)
    | null;
}
