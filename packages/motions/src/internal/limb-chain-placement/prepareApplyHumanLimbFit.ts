import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import type { HumanLimbFitPolicy } from "./HumanLimbFitPolicy";
import { prepareAdmitHumanLimbGoal } from "./prepareAdmitHumanLimbGoal";
import { prepareAdmitHumanLimbReach } from "./prepareAdmitHumanLimbReach";
import { prepareSolveHumanLimbFit } from "./prepareSolveHumanLimbFit";

/**
 * The limb fit an ordered refit applies (`refitHumanPosture`), the paired arms'
 * own fits (`HumanLimbPair`) and a leg probe (`HumanLegChain`), solved directly
 * by `prepareSolveHumanLimbFit` with no memory of earlier fits. The result shares the
 * records the fit leaves unchanged with the input pose, which every caller owns
 * or treats as immutable. A refit admits the whole pose once and tells each
 * of its limb fits so.
 * A goal with a coordinate that is not finite is refused before the solve
 * (`prepareAdmitHumanLimbGoal`), and so is an exact goal past the limb's reach
 * (`prepareAdmitHumanLimbReach`). The policy chooses the ordinary fit or the
 * owned continuous curve's current hinged correction
 * (`prepareSolveHumanLimbFit`).
 */
export function prepareApplyHumanLimbFit(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  policy: HumanLimbFitPolicy = "ordinary",
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
  rival?: IAutoMovieVector3,
  near?: IAutoMovieSwivelNear,
  admitted?: boolean,
  incumbent?: IAutoMovieSwivelSeed,
) => IAutoMovieSeededChainFit {
  const admitGoal: ReturnType<typeof prepareAdmitHumanLimbGoal> =
    prepareAdmitHumanLimbGoal(limb);
  const admitReach: ReturnType<typeof prepareAdmitHumanLimbReach> =
    prepareAdmitHumanLimbReach(body, limb);
  const solve: ReturnType<typeof prepareSolveHumanLimbFit> =
    prepareSolveHumanLimbFit({ body, limb, policy, frame: "root" });
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    placed: readonly AutoMovieHumanSide[],
    rival?: IAutoMovieVector3,
    near?: IAutoMovieSwivelNear,
    admitted: boolean = false,
    incumbent?: IAutoMovieSwivelSeed,
  ): IAutoMovieSeededChainFit =>
    solve({
      pose,
      goal: requireHumanValidation(admitReach(pose, admitGoal(goal))),
      placed,
      rival,
      near,
      admitted,
      incumbent,
    });
}
