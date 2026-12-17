import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareAssembleHumanPosture } from "../prepareAssembleHumanPosture";
import { prepareRefitHumanPosture } from "../prepareRefitHumanPosture";
import type { GraspStance } from "./GraspStance";

/**
 * Prepare the common prefix of a fixed stance's candidate wrist fits.
 *
 * As in MoveIt RobotState::updateLinkTransforms (5399d2990c18), only
 * descendants of a changed joint need updating. A world leg always
 * precedes either arm and has no dependency on its placement. Leave both
 * legs in the ordered solve if one follows an attachment. A refusal
 * stops every candidate at the same admitted prefix.
 */
export function prepareGraspStance(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  direct?: IAutoMoviePose,
  reuse?: (pose: IAutoMoviePose, fit: GraspStance) => GraspStance,
) => GraspStance {
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const refit: ReturnType<typeof prepareRefitHumanPosture> =
    prepareRefitHumanPosture(body, { assembled: true });
  return (
    posture: IAutoMovieMotionHumanPosture,
    direct?: IAutoMoviePose,
    reuse?: (pose: IAutoMoviePose, fit: GraspStance) => GraspStance,
  ): GraspStance => {
    const pose: IAutoMoviePose = direct ?? assemble(posture).pose;
    const { leftArm: _leftArm, rightArm: _rightArm, ...legs } = posture.limbs;
    const support: IAutoMovieMotionHumanResolveHumanPosture.ISeeded | undefined =
      (legs.leftLeg !== undefined || legs.rightLeg !== undefined) &&
      legs.leftLeg?.on === undefined && legs.rightLeg?.on === undefined
        ? refit(pose, legs, {})
        : undefined;
    const base: IAutoMoviePose = support?.pose ?? pose;
    const solve: GraspStance = (
      goals: IAutoMovieMotionHumanPosture["limbs"],
    ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded =>
      refit(base, goals, {});
    const fit: GraspStance = support?.admission?.success === false || reuse === undefined
      ? solve
      : reuse(base, solve);
    return (
      goals: IAutoMovieMotionHumanPosture["limbs"],
    ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded => {
      let fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded;
      if (support === undefined) fitted = fit(goals);
      else if (support.admission?.success === false) fitted = support;
      else {
        const { leftLeg: _leftLeg, rightLeg: _rightLeg, ...arms } = goals;
        fitted = fit(arms);
      }
      return posture.compression === undefined
        ? fitted
        : {
            ...fitted,
            pose: { ...fitted.pose, compression: posture.compression },
          };
    };
  };
}
