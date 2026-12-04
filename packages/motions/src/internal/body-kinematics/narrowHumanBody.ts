import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLimits,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { humanLimbReads } from "../../posture/internal/humanLimbReads";
import { humanSettledJoints } from "../../posture/internal/humanSettledJoints";
import { prepareHumanBodyChains } from "./prepareHumanBodyChains";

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

/*
 * A joint constraint narrowed to clinical ranges: each present axis
 * intersected with the range, a swing-twist limit's twist likewise, and a
 * flexed abduction's cap held under the abduction's maximum. An absent axis
 * stays locked.
 */
function narrowed(
  own: IAutoMovieJointConstraint,
  joint: IAutoMovieMotionHumanLimits.IJoint,
): IAutoMovieJointConstraint {
  const cut = (
    interval: IAutoMovieAngleRange,
    range: IAutoMovieMotionHumanLimits.IRange,
  ): IAutoMovieAngleRange => ({
    min: Math.max(interval.min, range.minimum),
    max: Math.min(interval.max, range.maximum),
  });
  return {
    ...own,
    flexion: own.flexion === null ? null : cut(own.flexion, joint.flexion),
    abduction:
      own.abduction === null ? null : cut(own.abduction, joint.abduction),
    twist: own.twist === null ? null : cut(own.twist, joint.twist),
    ...(own.swingTwist === undefined || own.swingTwist === null
      ? {}
      : {
          swingTwist: {
            ...own.swingTwist,
            twist: cut(own.swingTwist.twist, joint.twist),
          },
        }),
    ...(own.abductionFlexed === undefined || own.abductionFlexed === null
      ? {}
      : {
          abductionFlexed: {
            ...own.abductionFlexed,
            max: Math.min(own.abductionFlexed.max, joint.abduction.maximum),
          },
        }),
  };
}
