import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import type { IHumanPostureRoute } from "../../posture/internal/IHumanPostureRoute";
import { prepareFitHumanDigits } from "./prepareFitHumanDigits";
import { prepareRefitHumanPosture } from "../../posture/internal/prepareRefitHumanPosture";
import { prepareSelectHumanPostureGoals } from "./prepareSelectHumanPostureGoals";

/*
 * Fit an assembly's limb goals in order, then its digits. The assembly's
 * records are shared with the result where the fits leave them, and never
 * written. To fit other goals on the same assembly, give it those goals as its
 * `limbs`, turned into the world (`turnHumanPosture`).
 * Parameter body: The performer's body.
 * Parameter requested: The bones demanded; absent, all. A demand with no nearby
 * fit leaves the goals no demanded bone depends on unfitted.
 * Parameter route: How the limbs are solved; a base-free assembly by the
 * ordinary fit when absent.
 * Returns: The reader, at an assembly, left unchanged, each limb's nearby fit
 * to continue and what the route reads live, of the pose with the goals and
 * digits fitted, and each fitted limb's seed and value.
 */
export function prepareFitHumanPosture(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
  route: Pick<IHumanPostureRoute, "assembled" | "ownedPairJoints" | "policy"> = {
    assembled: true,
  },
): (
  assembled: IAutoMovieMotionHumanPosture.IAssembled,
  near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
  live?: Pick<IHumanPostureRoute, "assess" | "incumbents">,
) => IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
  const select: ReturnType<typeof prepareSelectHumanPostureGoals> | undefined =
    requested === undefined
      ? undefined
      : prepareSelectHumanPostureGoals(body, requested);
  const refit: ReturnType<typeof prepareRefitHumanPosture> =
    prepareRefitHumanPosture(body, route);
  const digits: ReturnType<typeof prepareFitHumanDigits> =
    prepareFitHumanDigits(body, requested);
  return (
    assembled: IAutoMovieMotionHumanPosture.IAssembled,
    near: IAutoMovieMotionHumanResolveHumanPosture.INear = {},
    live?: Pick<IHumanPostureRoute, "assess" | "incumbents">,
  ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded => {
    const posture: IAutoMovieMotionHumanPosture = {
      ...assembled.posture,
      limbs: assembled.limbs,
    };
    const limbs: IAutoMovieMotionHumanPosture["limbs"] =
      select === undefined || Object.keys(near).length !== 0
        ? posture.limbs
        : select(posture);
    const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = refit(
      assembled.pose,
      limbs,
      near,
      live,
    );
    return { ...solved, pose: digits(solved.pose, posture.digits) };
  };
}
