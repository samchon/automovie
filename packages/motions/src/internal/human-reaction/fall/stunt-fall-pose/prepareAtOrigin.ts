import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";
import {
  prepareResolveHumanPosture,
} from "../../../body-kinematics/prepareResolveHumanPosture";

/**
 * Reuse the bone demand when measuring different postures at root zero.
 *
 * The posture is solved where it stands, so its world limb goals (a planted
 * foot's point, bend and contact) agree with its root; the solved pose is then
 * moved rigidly by minus the root, which leaves every joint as solved.
 */
export function prepareAtOrigin(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones {
  const frames: IHumanPoseBones = preparePoseBones(body, requested);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones => {
    const pose: IAutoMoviePose = resolve(posture).pose;
    return frames(
      pose.root === null
        ? pose
        : {
            ...pose,
            root: {
              ...pose.root,
              translation: AutoMovieEngineVector3.subtract(
                pose.root.translation,
                posture.root,
              ),
            },
          },
    );
  };
}
