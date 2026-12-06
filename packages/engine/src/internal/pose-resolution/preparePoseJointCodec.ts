import type { AutoMovieHumanoidBone, IAutoMovieJointAxes, IAutoMovieJointConstraint, IAutoMoviePoseJointCodec, IAutoMoviePoseRig, IAutoMovieQuaternion, IAutoMovieResolvedJointAngles, IAutoMovieRestFrame } from "@automovie/interface";

import { readJointRomConstraint } from "../joint-rom/readJointRomConstraint";
import { prepareJointComposer } from "../kinematics/forward-kinematics/prepareJointComposer";
import { skeletonJointAxes } from "../kinematics/joint-axes/skeletonJointAxes";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import { BONE_NAMES } from "../skeleton-bones/BONE_NAMES";
import type { ICodecBone } from "./ICodecBone";
import { mobile } from "./mobile";
import { prepareJointReader } from "./prepareJointReader";

export function preparePoseJointCodec(
  rig?: IAutoMoviePoseRig,
): IAutoMoviePoseJointCodec.ICodec {
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    rig === undefined
      ? {}
      : skeletonJointAxes(
          rig.skeleton,
          rig.jointAxes,
        );
  const declared: (IAutoMovieJointConstraint | null | undefined)[] = [];
  for (const bone of rig?.skeleton.bones ?? [])
    declared[BONE_INDEX[bone.bone]] = bone.constraint ?? null;
  const codecs: readonly ICodecBone[] = BONE_NAMES.map(
    (bone: AutoMovieHumanoidBone, index: number): ICodecBone => {
      const frame: IAutoMovieRestFrame | undefined = rig?.restFrames?.[bone];
      const constraint: IAutoMovieJointConstraint | null =
        rig === undefined
          ? null
          : readJointRomConstraint(
              bone,
              declared[index] ?? null,
            );
      return {
        rotation: prepareJointComposer(axes[bone], frame),
        angles: prepareJointReader(
          axes[bone],
          frame,
          rig === undefined ? undefined : { bone, constraint },
        ),
        ball:
          constraint === null ||
          (mobile(constraint.flexion) &&
            mobile(constraint.abduction) &&
            mobile(constraint.twist)),
      };
    },
  );
  return {
    rotation: (
      bone: number,
      angles: readonly [number, number, number],
    ): IAutoMovieQuaternion =>
      codecs[bone]!.rotation({
        flexion: angles[0],
        abduction: angles[1],
        twist: angles[2],
      }),
    angles: (
      bone: number,
      rotation: IAutoMovieQuaternion,
    ): [number, number, number] => {
      const a: IAutoMovieResolvedJointAngles =
        codecs[bone]!.angles(rotation);
      return [a.flexion, a.abduction, a.twist];
    },
    ball: (bone: number): boolean => codecs[bone]!.ball,
  };
}
