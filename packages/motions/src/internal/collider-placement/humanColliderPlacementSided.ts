import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanColliderRig } from "../../internal/collider-placement/HumanColliderRig";
import { humanColliderPlacementMirrored } from "../../internal/collider-placement/humanColliderPlacementMirrored";

/**
 * Read unchanged neutral data, a left segment from the first right one of its
 * name.
 */
export function humanColliderPlacementSided(
  body: Pick<IAutoMovieMotionHumanBody, HumanColliderRig>,
): IAutoMovieMotionHumanColliders.INeutral {
  function own(
    segment: IAutoMoviePhysicalSegment,
  ): IAutoMovieMotionHumanColliders.ISegment | null {
    const rest: IAutoMovieVector3 | undefined =
      body.rest[
        AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone]
      ];
    return rest === undefined
      ? null
      : {
          bone: segment.bone,
          offset: AutoMovieEngineVector3.subtract(
            segment.neutral.position,
            rest,
          ),
          rotation: segment.neutral.rotation,
          shapes: segment.shapes,
        };
  }
  function twin(name: string): IAutoMoviePhysicalSegment | undefined {
    return body.profile.segments.find(
      (segment: IAutoMoviePhysicalSegment): boolean => segment.bone === name,
    );
  }
  const out: IAutoMovieMotionHumanColliders.ISegment[] = [];
  for (const segment of body.profile.segments) {
    const mirroredFrom: IAutoMoviePhysicalSegment | undefined =
      segment.bone.startsWith("left")
        ? twin(`right${segment.bone.slice(4)}`)
        : undefined;
    const read: IAutoMovieMotionHumanColliders.ISegment | null = own(
      mirroredFrom ?? segment,
    );
    if (read === null) continue;
    out.push(
      mirroredFrom === undefined
        ? read
        : humanColliderPlacementMirrored(read, segment.bone),
    );
  }
  const bones: AutoMovieHumanoidBone[] = [];
  for (const segment of out) {
    const bone: AutoMovieHumanoidBone | undefined = body.skeleton.bones.find(
      (known: IAutoMovieBone): boolean => known.bone === segment.bone,
    )?.bone;
    if (bone !== undefined && !bones.includes(bone)) bones.push(bone);
  }
  return { segments: out, bones };
}
