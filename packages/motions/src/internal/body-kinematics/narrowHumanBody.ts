import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLimits,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { humanLimbReads } from "../limb-chain-placement/humanLimbReads";
import { humanSettledJoints } from "./humanSettledJoints";
import { prepareHumanBodyChains } from "./prepareHumanBodyChains";
import { narrowed } from "./narrow-human-body/narrowed";

/** Clamp selected joints on the original rig and rebuild its bound readers. */
export function narrowHumanBody(
  body: IAutoMovieMotionHumanBody,
  joints: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanLimits.IJoint>>
  >,
): IAutoMovieMotionHumanBody {
  const source: IAutoMovieMotionHumanBody = body.source ?? body;
  if (Object.keys(joints).length === 0) return source;

  const records: IAutoMovieBone[] = source.skeleton.bones.map(
    (bone: IAutoMovieBone): IAutoMovieBone => {
      const joint: IAutoMovieMotionHumanLimits.IJoint | undefined =
        joints[bone.bone];
      const own: IAutoMovieJointConstraint | null =
        AutoMovieEngineKinematics.getConstraint(
          bone.bone,
          bone.constraint ?? null,
        );
      return joint === undefined || own === null
        ? bone
        : { ...bone, constraint: narrowed(own, joint) };
    },
  );
  const skeleton: IAutoMovieSkeleton = { ...source.skeleton, bones: records };
  // Narrowing keeps every bone, so a record stands at its source's index.
  const bones: (IAutoMovieBone | undefined)[] = [];
  records.forEach((record: IAutoMovieBone): void => {
    bones[AutoMovieEngineBoneIndex[record.bone]] = record;
  });
  const chains: IAutoMovieMotionHumanBody["chains"] = prepareHumanBodyChains(
    skeleton,
    source.poseResolution,
  );
  return {
    ...source,
    source,
    skeleton,
    bones,
    chains,
    projection: AutoMovieEngineKinematics.prepareClampPose(skeleton),
    settled: humanSettledJoints(skeleton),
    reads: humanLimbReads(skeleton, source.poseResolution, chains),
  };
}
