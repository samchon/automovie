import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "./IHumanPoseBones";
import type { ICapsule } from "./prepare-human-grip-phalanges/ICapsule";
import { preparePoseBones } from "./preparePoseBones";

/**
 * Resolve the requested phalanges once on the rest hand. Consumers that
 * measure their core segments share those same frames with capsule placement.
 */
export function prepareHumanGripFrames(
  body: IAutoMovieMotionHumanBody,
  names: readonly AutoMovieHumanoidBone[],
  neighbour?: AutoMovieHumanoidBone,
  overlap?: IAutoMovieCurlChainUntilContact.IRestOverlap,
): {
  frames: (
    joints: IAutoMovieMotionHumanPosture["joints"],
  ) => IAutoMovieResolvedBones;
  capsules: (
    resolved: IAutoMovieResolvedBones,
  ) => IAutoMovieCurlChainUntilContact.ICollider[];
} {
  const skeleton: string = body.skeleton.id;
  const posed: IHumanPoseBones = preparePoseBones(
    body,
    names.filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    ),
  );
  const capsules: readonly ICapsule[] = names.flatMap(
    (name: AutoMovieHumanoidBone): ICapsule[] =>
      (
        body.profile.segments.find(
          (s: IAutoMoviePhysicalSegment): boolean => s.bone === name,
        )?.shapes ?? []
      )
        .filter(
          (shape: IAutoMoviePhysicalShape): shape is ICapsule["shape"] =>
            shape.kind === "capsule",
        )
        .map(
          (shape: ICapsule["shape"], at: number): ICapsule => ({
            index: AutoMovieCoreBoneIndex[name],
            shape,
            rest:
              name === neighbour && overlap !== undefined && at === 0
                ? { restOverlap: overlap }
                : {},
          }),
        ),
  );
  const frames = (
    joints: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieResolvedBones =>
    posed({
      skeleton,
      root: null,
      joints: (
        Object.entries(joints) as [
          AutoMovieHumanoidBone,
          readonly [number, number, number],
        ][]
      ).map(([bone, [flexion, abduction, twist]]): IAutoMovieJointPose => ({
        bone,
        flexion,
        abduction,
        twist,
      })),
    });
  const place = (
    resolved: IAutoMovieResolvedBones,
  ): IAutoMovieCurlChainUntilContact.ICollider[] => {
    const out: IAutoMovieCurlChainUntilContact.ICollider[] = [];
    for (const { index, shape, rest } of capsules) {
      const placed: IAutoMovieResolvedBone | undefined = resolved[index];
      if (placed === undefined) continue;
      out.push({
        shape,
        frame: {
          position: placed.worldPosition,
          rotation: placed.worldRotation,
        },
        ...rest,
      });
    }
    return out;
  };
  return { frames, capsules: place };
}
