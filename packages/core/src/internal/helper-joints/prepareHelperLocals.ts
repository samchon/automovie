import type {
  AutoMovieSkinHelperBone,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { indexResolvedBones } from "../kinematics/indexResolvedBones";
import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import { prepareJointToQuaternion } from "../pose-resolution/prepareJointToQuaternion";
import { multiply } from "../rotation/quaternion";
import type { IHelperLocal } from "./IHelperLocal";
import type { IHelperSegmentTwist } from "./IHelperSegmentTwist";
import { helperTurnsBySegment } from "./helperTurnsBySegment";
import { prepareHelperSegmentTwists } from "./prepareHelperSegmentTwists";
import { readSegmentTwists } from "./readSegmentTwists";

/**
 * Prepare the posed local frames of a skeleton's helpers from a pose's helper
 * articulation.
 *
 * A helper's local rotation is its rest rotation times its clinical angles
 * composed on its axes, as a humanoid bone's is, its local translation is its
 * rest translation plus the pose's slide, and its scale is the pose's, one
 * where the pose gives none. A helper with `segmentTwist` instead turns about
 * its rest X axis by its share of its limb segment's twist
 * (`IAutoMovieHelperSegmentTwist`). A helper the pose does not list rests; a
 * segment-twist helper rests without posed bones. The pose is read as given:
 * gaze, expression joints, follow, drivers and the clamp are resolved on it
 * before.
 *
 * Source of the segment shares: NVIDIA SOMA-X (01ab5b5, Apache-2.0),
 * `soma/procedural_transforms.py` `SOMAProceduralParameterTransform`.
 *
 * @param helpers The skeleton's helpers, parents before children.
 * @param rest The skeleton's rest bones; needed when a helper has
 *   `segmentTwist`.
 * @returns The reader of a pose and its resolved bones, listing one local
 *   frame per helper in `helpers` order, in records reused across calls.
 */
export function prepareHelperLocals(
  helpers: readonly IAutoMovieHelperBone[],
  rest?: readonly IAutoMovieResolvedBone[],
): (
  pose: Pick<IAutoMoviePose, "helpers">,
  posed?: readonly IAutoMovieResolvedBone[],
) => readonly IHelperLocal[] {
  const slots: Map<AutoMovieSkinHelperBone, number> = new Map(
    helpers.map((helper: IAutoMovieHelperBone, index: number): [
      AutoMovieSkinHelperBone,
      number,
    ] => [helper.bone, index]),
  );
  const compose: IJointComposer[] = helpers.map(
    (helper: IAutoMovieHelperBone): IJointComposer =>
      prepareJointToQuaternion(helper.axes),
  );
  const segments: IHelperSegmentTwist[] = prepareHelperSegmentTwists(
    helpers,
    rest,
  );
  const output: IHelperLocal[] = helpers.map(
    (helper: IAutoMovieHelperBone): IHelperLocal => ({
      translation: { ...helper.rest.translation },
      rotation: helper.rest.rotation,
      scale: { x: 1, y: 1, z: 1 },
    }),
  );
  return (
    pose: Pick<IAutoMoviePose, "helpers">,
    posed?: readonly IAutoMovieResolvedBone[],
  ): readonly IHelperLocal[] => {
    for (let i: number = 0; i < helpers.length; ++i) {
      const helperRest: IAutoMovieTransform = helpers[i]!.rest;
      const local: IHelperLocal = output[i]!;
      local.rotation = helperRest.rotation;
      local.translation.x = helperRest.translation.x;
      local.translation.y = helperRest.translation.y;
      local.translation.z = helperRest.translation.z;
      local.scale.x = 1;
      local.scale.y = 1;
      local.scale.z = 1;
    }
    for (const helper of pose.helpers ?? []) {
      const slot: number | undefined = slots.get(helper.bone);
      if (slot === undefined) continue;
      const local: IHelperLocal = output[slot]!;
      if (!helperTurnsBySegment(helpers[slot]!) && !isUnturned(helper))
        local.rotation = multiply(
          helpers[slot]!.rest.rotation,
          compose[slot]!(helper),
        );
      const slide: IAutoMovieVector3 | null | undefined = helper.translation;
      if (slide !== undefined && slide !== null) {
        local.translation.x += slide.x;
        local.translation.y += slide.y;
        local.translation.z += slide.z;
      }
      const scale: IAutoMovieVector3 | null | undefined = helper.scale;
      if (scale !== undefined && scale !== null) {
        local.scale.x = scale.x;
        local.scale.y = scale.y;
        local.scale.z = scale.z;
      }
    }
    if (posed !== undefined && segments.length !== 0) {
      const bones: IAutoMovieResolvedBones = indexResolvedBones(posed);
      for (const segment of segments) {
        const { inherited, local, carried } = readSegmentTwists(bones, segment);
        for (const { slot, fraction } of segment.helpers) {
          // The helper rides a bone that has turned by `carried` already.
          const half: number =
            (inherited * (fraction - 1) + local * fraction - carried) / 2;
          output[slot]!.rotation = multiply(segment.start.align, {
            x: Math.sin(half),
            y: 0,
            z: 0,
            w: Math.cos(half),
          });
        }
      }
    }
    return output;
  };
}

function isUnturned(pose: IAutoMovieHelperPose): boolean {
  return (
    (pose.flexion ?? 0) === 0 &&
    (pose.abduction ?? 0) === 0 &&
    (pose.twist ?? 0) === 0
  );
}
