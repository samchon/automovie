import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { TRAVELLING } from "./crawl-down-timing/TRAVELLING";

/**
 * Time the crawl's support-transfer keys by cumulative limb-joint travel. The
 * first descent fixes the pace at the supplied sitting duration.
 * Parameter body: The unchanged performer.
 * Parameter keys: Ordered support-transfer postures, with a nonzero first
 * transition.
 * Parameter sit: Seconds assigned to the first transition.
 * Parameter poses: Optional pre-resolved poses for any keys already resolved.
 * Parameter symmetric: Whether left and right limbs mirror across the sagittal
 * plane so left-side travel alone determines the ratio (halving limb IK).
 * Returns: Each key's seconds from the first, starting at zero.
 */
export function crawlDownTiming(
  body: IAutoMovieMotionHumanBody,
  keys: readonly IAutoMovieMotionHumanPosture[],
  sit: number,
  poses?: readonly (IAutoMoviePose | undefined)[],
  symmetric: boolean = false,
): number[] {
  const tracked: readonly AutoMovieHumanoidBone[] = symmetric
    ? TRAVELLING.slice(0, 6)
    : TRAVELLING;
  const frames: IHumanPoseBones = preparePoseBones(body, tracked);
  const resolve = prepareResolveHumanPosture(body, tracked);
  const bones: IAutoMovieResolvedBones[] = keys.map(
    (
      key: IAutoMovieMotionHumanPosture,
      index: number,
    ): IAutoMovieResolvedBones => {
      const pre: IAutoMoviePose | undefined = poses?.[index];
      if (pre !== undefined) return frames(pre);
      if (!symmetric) return frames(resolve(key).pose);
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      if (key.limbs.leftLeg !== undefined) limbs.leftLeg = key.limbs.leftLeg;
      if (key.limbs.leftArm !== undefined) limbs.leftArm = key.limbs.leftArm;
      return frames(resolve({ ...key, limbs }).pose);
    },
  );
  const travel: number[] = [0];
  for (let i: number = 1; i < bones.length; i++)
    travel.push(
      travel[i - 1]! +
        tracked.reduce(
          (sum: number, bone: AutoMovieHumanoidBone): number =>
            sum +
            AutoMovieCoreVector3.length(
              AutoMovieCoreVector3.subtract(
                bones[i]![AutoMovieCoreBoneIndex[bone]]!.worldPosition,
                bones[i - 1]![AutoMovieCoreBoneIndex[bone]]!.worldPosition,
              ),
            ),
          0,
        ),
    );
  return travel.map(
    (distance: number): number => (sit * distance) / travel[1]!,
  );
}
