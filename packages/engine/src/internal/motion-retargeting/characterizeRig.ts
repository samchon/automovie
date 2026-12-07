import {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  type IAutoMovieHumanoidRigCharacterization,
  type IAutoMovieRestFrame,
} from "@automovie/interface";

import type { ICharacterizeRigProps } from "./ICharacterizeRigProps";

export function characterizeRig(
  props: ICharacterizeRigProps,
): IAutoMovieHumanoidRigCharacterization {
  const slots: AutoMovieHumanoidBone[] = props.skeleton.bones.map(
    (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
  );
  const boneMap: Partial<Record<AutoMovieHumanoidBone, string>> = {};
  const jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    {};
  const restFrames: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
  > = {};

  for (const slot of slots) {
    boneMap[slot] = props.binding?.boneMap[slot] ?? slot;
    if (props.jointAxes[slot] !== undefined)
      jointAxes[slot] = props.jointAxes[slot];
    if (props.restFrames[slot] !== undefined)
      restFrames[slot] = props.restFrames[slot];
  }

  return {
    skeleton: props.skeleton.id,
    boneMap,
    height: props.height,
    jointAxes,
    restFrames,
  };
}
