import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { ZERO } from "../reference-frames/ZERO";
import type { IPrepareHumanKeyedSupportGoal as IGoal } from "./IPrepareHumanKeyedSupportGoal";

/**
 * Register the preferred shape to its settled material sites before fitting.
 *
 * A key states the body's shape and its pitch about the entry root, which
 * stands at the floor, so a folded or pitched key seeds its contacts far from
 * their supports: a squat's feet under the floor, a handstand's 1.6 m off.
 * The seed is moved rigidly until the mean of its bearing contact points
 * meets the mean of their targets, and the fit starts from the key's own
 * shape on its supports.
 *
 * Parameter resolve: The body's posture resolver.
 * Parameter frames: The body's pose-to-bones reader.
 * Returns: The seed moved onto the contacts, or unmoved with none. `former` is
 * the posture before it, whose hips give the place across the floor that no
 * stated contact does.
 */
export function prepareHumanKeyedSupportRegistration(
  resolve: ReturnType<typeof prepareResolveHumanPosture>,
  frames: ReturnType<typeof preparePoseBones>,
): (
  seed: IAutoMovieMotionHumanPosture,
  goals: readonly IGoal[],
  former?: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  return (seed, goals, former) => {
    if (goals.length === 0) return seed;
    const bones: IAutoMovieResolvedBones = frames(resolve(seed).pose);
    const points: IAutoMovieVector3[] = goals.map(
      ({ contact }: IGoal): IAutoMovieVector3 => {
        const bone = bones[AutoMovieCoreBoneIndex[contact.frame.bone]]!;
        return AutoMovieCoreVector3.add(
          bone.worldPosition,
          AutoMovieCoreQuaternion.rotateVector(
            bone.worldRotation,
            contact.frame.point,
          ),
        );
      },
    );
    const targets: IAutoMovieVector3[] = goals.map(
      ({ frame }: IGoal): IAutoMovieVector3 => frame.position,
    );
    const stated: readonly number[] = goals.flatMap(
      ({ contact }: IGoal, i: number): number[] =>
        contact.unplaced === undefined ? [i] : [],
    );
    // A part that lands where the posture brings it settles no place across the
    // floor: the stated contacts do, or the hips stay over their former place.
    const across: IAutoMovieVector3 =
      stated.length !== 0
        ? AutoMovieCoreVector3.subtract(
            AutoMovieCoreVector3.mean(stated.map((i) => targets[i]!)),
            AutoMovieCoreVector3.mean(stated.map((i) => points[i]!)),
          )
        : former === undefined
          ? ZERO
          : AutoMovieCoreVector3.subtract(
              hipsOf(frames(resolve(former).pose)),
              hipsOf(bones),
            );
    const up: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.mean(targets),
      AutoMovieCoreVector3.mean(points),
    );
    return {
      ...seed,
      root: AutoMovieCoreVector3.add(seed.root, { ...across, y: up.y }),
    };
  };
}

/** The pelvis's place. */
function hipsOf(bones: IAutoMovieResolvedBones): IAutoMovieVector3 {
  return bones[AutoMovieCoreBoneIndex.hips]!.worldPosition;
}
