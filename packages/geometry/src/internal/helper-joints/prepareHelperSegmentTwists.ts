import type {
  AutoMovieHumanoidBone,
  IAutoMovieHelperBone,
  IAutoMovieHelperSegmentTwist,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { indexResolvedBones } from "../kinematics/indexResolvedBones";
import { inverse, multiply, normalize } from "../rotation/quaternion";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import type { IHelperSegmentTwist } from "./IHelperSegmentTwist";
import { helperTurnsBySegment } from "./helperTurnsBySegment";

/**
 * Prepare the twist channels of a skeleton's limb segments from its rest bones.
 *
 * A segment's rest frame is its helpers' rest frame, whose X axis runs along
 * the segment. Helpers of one bone that name the same parent, end and rest
 * frame share one entry, so a pose reads each channel once.
 *
 * Source: NVIDIA SOMA-X (01ab5b5, Apache-2.0), `soma/procedural_transforms.py`
 * `_aligned_virtual_quaternions`, whose `conj(bind) * align` this precomputes.
 *
 * @param helpers The skeleton's helpers, parents before children.
 * @param rest The skeleton's rest bones.
 * @returns One entry per segment; none without segment-twist helpers.
 */
export function prepareHelperSegmentTwists(
  helpers: readonly IAutoMovieHelperBone[],
  rest: readonly IAutoMovieResolvedBone[] | undefined,
): IHelperSegmentTwist[] {
  if (!helpers.some(helperTurnsBySegment)) return [];
  if (rest === undefined)
    throw new Error(
      "helpers that turn by segmentTwist need the skeleton's rest bones",
    );
  const bones: IAutoMovieResolvedBones = indexResolvedBones(rest);
  function worldOf(bone: AutoMovieHumanoidBone): IAutoMovieQuaternion {
    const found: IAutoMovieResolvedBone | undefined = bones[BONE_INDEX[bone]];
    if (found === undefined)
      throw new Error(
        `a helper's segmentTwist reads "${bone}", which the rest bones lack`,
      );
    return found.worldRotation;
  }
  const segments: IHelperSegmentTwist[] = [];
  helpers.forEach((helper: IAutoMovieHelperBone, slot: number): void => {
    const twist: IAutoMovieHelperSegmentTwist | null | undefined =
      helper.segmentTwist;
    if (twist === undefined || twist === null) return;
    const bone: AutoMovieHumanoidBone = helper.parent as AutoMovieHumanoidBone;
    const start: IHelperSegmentTwist.IBone = {
      index: BONE_INDEX[bone],
      align: normalize(helper.rest.rotation),
    };
    const frame: IAutoMovieQuaternion = multiply(worldOf(bone), start.align);
    function bind(
      name: AutoMovieHumanoidBone | null,
    ): IHelperSegmentTwist.IBone | null {
      return name === null
        ? null
        : {
            index: BONE_INDEX[name],
            align: normalize(multiply(inverse(worldOf(name)), frame)),
          };
    }
    const parent: number | undefined =
      twist.parent === null ? undefined : BONE_INDEX[twist.parent];
    const end: number | undefined =
      twist.end === null ? undefined : BONE_INDEX[twist.end];
    const carriesEnd: boolean = twist.carriesEnd ?? false;
    let segment: IHelperSegmentTwist | undefined = segments.find(
      (other: IHelperSegmentTwist): boolean =>
        other.start.index === start.index &&
        other.parent?.index === parent &&
        other.end?.index === end &&
        other.carriesEnd === carriesEnd &&
        other.start.align.x === start.align.x &&
        other.start.align.y === start.align.y &&
        other.start.align.z === start.align.z &&
        other.start.align.w === start.align.w,
    );
    if (segment === undefined) {
      segment = {
        start,
        parent: bind(twist.parent),
        end: bind(twist.end),
        carriesEnd,
        helpers: [],
      };
      segments.push(segment);
    }
    segment.helpers.push({ slot, fraction: twist.fraction });
  });
  return segments;
}
