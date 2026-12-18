import { AutoMovieCoreBoneIndex, AutoMovieCoreTransform } from "@automovie/core";
import type {
  IAutoMovieBone,
  IAutoMovieClampPose,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { turnPosture } from "./turnPosture";

/**
 * Assemble a posture's root, turned limb goals and direct joints into a pose.
 *
 * Each set joint uses the body's own joint range projection for its bone;
 * an unset joint uses the base record for that bone, or clinical zero. Root
 * and heading turn through {@link turnPosture} before any fit.
 *
 * @param body The performer's body.
 * @returns The reader of the assembled pose from a posture and optional base.
 */
export function assemblePosture(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  base?: IAutoMoviePose,
) => IAutoMovieMotionHumanPosture.IAssembled {
  const projection: IAutoMovieClampPose.IPrepared = body.projection;
  const skeleton: string = body.skeleton.id;
  const bones: readonly { readonly bone: IAutoMovieBone["bone"]; readonly index: number }[] =
    body.skeleton.bones.map(({ bone }: IAutoMovieBone) => ({
      bone,
      index: AutoMovieCoreBoneIndex[bone],
    }));
  const boneCount: number = bones.length;
  return (
    posture: IAutoMovieMotionHumanPosture,
    base?: IAutoMoviePose,
  ): IAutoMovieMotionHumanPosture.IAssembled => {
    let kept: (IAutoMovieJointPose | undefined)[] | undefined;
    if (base !== undefined) {
      kept = [];
      const baseJoints: readonly IAutoMovieJointPose[] = base.joints;
      for (let i: number = 0; i < baseJoints.length; ++i) {
        const joint: IAutoMovieJointPose = baseJoints[i]!;
        kept[AutoMovieCoreBoneIndex[joint.bone]] = joint;
      }
    }
    const turned: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
      turnPosture(posture);
    const root: NonNullable<IAutoMoviePose["root"]> =
      AutoMovieCoreTransform.of({ ...turned.position }, turned.rotation);
    const sourceJoints: IAutoMovieMotionHumanPosture["joints"] = posture.joints;
    const joints: IAutoMovieJointPose[] = new Array<IAutoMovieJointPose>(boneCount);
    for (let i: number = 0; i < boneCount; ++i) {
      const { bone, index } = bones[i]!;
      const set: readonly [number, number, number] | undefined = sourceJoints[bone];
      joints[i] = set === undefined
        ? projection.joints(
            kept?.[index] ?? { bone, flexion: 0, abduction: 0, twist: 0 },
          )
        : projection.values(bone, set[0], set[1], set[2]);
    }
    return {
      posture,
      pose: { skeleton, root, joints },
      limbs: turned.limbs,
      ...(base === undefined ? {} : { base }),
    };
  };
}
