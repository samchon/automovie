import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { first } from "./first";
import { second } from "./second";

/**
 * One foot's place on the pose shown, and its one-sided rates over three
 * frames, newest first.
 */
export function prepareFoot(
  side: AutoMovieHumanSide,
  step: number,
): (
  shown: IAutoMovieResolvedBones,
  frames: readonly IAutoMovieResolvedBones[],
  supports: readonly IAutoMovieMotionHumanEntryState.ISupport[],
) => IAutoMovieMotionHumanEntryState.IFoot {
  const part: "leftFoot" | "rightFoot" = `${side}Foot`;
  const index: number = AutoMovieEngineBoneIndex[part];
  return (
    shown: IAutoMovieResolvedBones,
    frames: readonly IAutoMovieResolvedBones[],
    supports: readonly IAutoMovieMotionHumanEntryState.ISupport[],
  ): IAutoMovieMotionHumanEntryState.IFoot => {
    const here: IAutoMovieResolvedBone = shown[index]!;
    const bones: readonly IAutoMovieResolvedBone[] = frames.map(
      (frame: IAutoMovieResolvedBones): IAutoMovieResolvedBone =>
        frame[index]!,
    );
    const places: readonly IAutoMovieVector3[] = bones.map(
      (bone: IAutoMovieResolvedBone): IAutoMovieVector3 => bone.worldPosition,
    );
    const turns: readonly IAutoMovieVector3[] = bones.map(
      (bone: IAutoMovieResolvedBone): IAutoMovieVector3 =>
        AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
          AutoMovieEngineQuaternion.multiply(
            bone.worldRotation,
            AutoMovieEngineQuaternion.inverse(bones[0]!.worldRotation),
          ),
        ),
    );
    return {
      ankle: here.worldPosition,
      rotation: here.worldRotation,
      planted: supports.some(
        (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          support.part === part &&
          (support.kind === "plant" || support.kind === "pivot"),
      ),
      velocity: first(places, step),
      acceleration: second(places, step),
      spin: first(turns, step),
    };
  };
}
