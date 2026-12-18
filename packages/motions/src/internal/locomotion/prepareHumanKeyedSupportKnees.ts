import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import type { IPrepareHumanKeyedSupportGoal as IGoal } from "./IPrepareHumanKeyedSupportGoal";

/**
 * Bend each planted leg's knee as far as its hips, held by their own contact,
 * lie closer to its ankle than the leg's length.
 *
 * A key states the body's shape, not its legs' bend: a seated key leaves the
 * knees straight. At full extension the hip-to-ankle distance is stationary in
 * the knee's flexion, so a fit started there finds no way to shorten the leg
 * and stops with the seat bones the leg's excess above the seat. The two-link
 * leg's knee follows in closed form from the distance d between the hip joint
 * and the ankle and the thigh and shank lengths t and s, d² = t² + s² + 2ts
 * cos θ (Tolani, Goswami and Badler 2000, Graphical Models 62:353, §3); the fit
 * then orients the bent leg. A knee the key already bends further keeps its
 * bend.
 *
 * @param resolve The body's posture resolver.
 * @param frames The body's pose-to-bones reader.
 * @returns The seed with its knees bent, or unchanged when no contact holds
 *   the hips or no planted leg is too long for them.
 */
export function prepareHumanKeyedSupportKnees(
  resolve: ReturnType<typeof prepareResolveHumanPosture>,
  frames: ReturnType<typeof preparePoseBones>,
): (
  seed: IAutoMovieMotionHumanPosture,
  goals: readonly IGoal[],
) => IAutoMovieMotionHumanPosture {
  return (seed, goals) => {
    const hips: IGoal | undefined = goals.find(
      ({ contact }: IGoal): boolean => contact.frame.bone === "hips",
    );
    if (hips === undefined) return seed;
    const bones: IAutoMovieResolvedBones = frames(resolve(seed).pose);
    const placed = ({ contact, frame }: IGoal): IAutoMovieVector3 =>
      AutoMovieCoreVector3.subtract(frame.position, pointOf(bones, contact.frame));
    const shift: IAutoMovieVector3 = placed(hips);
    let joints: IAutoMovieMotionHumanPosture["joints"] | undefined;
    for (const side of SIDES) {
      const foot: IGoal | undefined = goals.find(
        ({ contact }: IGoal): boolean => contact.frame.bone === `${side}Foot`,
      );
      if (foot === undefined) continue;
      const hip: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex[`${side}UpperLeg`]]!.worldPosition;
      const knee: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex[`${side}LowerLeg`]]!.worldPosition;
      const ankle: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex[`${side}Foot`]]!.worldPosition;
      const thigh: number = AutoMovieCoreVector3.distance(hip, knee);
      const shank: number = AutoMovieCoreVector3.distance(knee, ankle);
      const reach: number = AutoMovieCoreVector3.distance(
        AutoMovieCoreVector3.add(hip, shift),
        AutoMovieCoreVector3.add(ankle, placed(foot)),
      );
      if (reach >= thigh + shank) continue;
      const cosine: number = Math.max(
        -1,
        Math.min(1, (reach * reach - thigh * thigh - shank * shank) / (2 * thigh * shank)),
      );
      const flexion: number = (Math.acos(cosine) * 180) / Math.PI;
      const bone: `${AutoMovieHumanSide}LowerLeg` = `${side}LowerLeg`;
      const [own = 0, abduction = 0, twist = 0] = seed.joints[bone] ?? [];
      if (own >= flexion) continue;
      (joints ??= { ...seed.joints })[bone] = [flexion, abduction, twist];
    }
    return joints === undefined ? seed : { ...seed, joints };
  };
}

/** A contact's point on its bone, in the world. */
function pointOf(
  bones: IAutoMovieResolvedBones,
  frame: IGoal["contact"]["frame"],
): IAutoMovieVector3 {
  const bone = bones[AutoMovieCoreBoneIndex[frame.bone]]!;
  return AutoMovieCoreVector3.add(
    bone.worldPosition,
    AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, frame.point),
  );
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
