import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { preparePose as autoMovieMotionHumanAuditTanglePreparePose } from "../../collider-audit/auto-movie-motion-human-audit-tangle/preparePose";

/**
 * The deepest pair of a pose's tangle reading with a held arm's segment in
 * it, past the audit's limit (`AquaticHeld.clear`); none when every held arm
 * clears.
 */
export function prepareDeepest(
  body: IAutoMovieMotionHumanBody,
  arms: readonly RegExp[],
): (
  pose: IAutoMoviePose,
) => IAutoMovieMotionHumanAuditTangle.IPair | undefined {
  const bonesOf = preparePoseBones(body);
  const measure = autoMovieMotionHumanAuditTanglePreparePose(body);
  const member: boolean[] = [];
  for (const bone of Object.keys(
    AutoMovieCoreBoneIndex,
  ) as AutoMovieHumanoidBone[])
    member[AutoMovieCoreBoneIndex[bone]] = arms.some((arm) => arm.test(bone));
  return (
    pose: IAutoMoviePose,
  ): IAutoMovieMotionHumanAuditTangle.IPair | undefined => {
    let worst: IAutoMovieMotionHumanAuditTangle.IPair | undefined;
    for (const pair of measure(bonesOf(pose)))
      if (
        pair.depth > AutoMovieCoreFilmTolerance.SELF &&
        (worst === undefined || pair.depth > worst.depth) &&
        (member[AutoMovieCoreBoneIndex[pair.a]] ||
          member[AutoMovieCoreBoneIndex[pair.b]])
      )
        worst = pair;
    return worst;
  };
}
