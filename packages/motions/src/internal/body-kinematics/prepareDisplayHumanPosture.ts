import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareRefitHumanPosture } from "../../posture/internal/prepareRefitHumanPosture";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * The pose a posture displays, as a performance's evaluator shows it: the
 * posture resolved (`prepareResolveHumanPosture`), every joint projected into
 * the body's range of motion (`IAutoMovieMotionHumanBody.projection`), then
 * each planted limb fitted again on that clamped pose
 * (`prepareRefitHumanPosture`), so the
 * clamp never lifts a plant. The planted refit is the evaluator's last stage,
 * which an animation system runs after its range constraints so contacts stay
 * exact (ozz-animation 744eb9d, samples/foot_ik/sample_foot_ik.cc, the foot
 * IK applied after the sampled and clamped pose).
 * Parameter body: The performer's body.
 * Parameter base: A pose whose joints stand for the bones the posture neither
 * sets nor solves; clinical zero when absent.
 * Returns: The reader of the displayed pose, a fresh pose, from the posture.
 */
export function prepareDisplayHumanPosture(
  body: IAutoMovieMotionHumanBody,
  base?: IAutoMoviePose,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const refit: ReturnType<typeof prepareRefitHumanPosture> =
    prepareRefitHumanPosture(body);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMoviePose => {
    const resolved: IAutoMoviePose = resolve(posture, { base }).pose;
    const clamped: IAutoMoviePose = body.projection(resolved);
    const plants: IAutoMovieMotionHumanPosture["limbs"] = Object.fromEntries(
      Object.entries(posture.limbs).filter(
        ([, goal]: [string, IAutoMovieHumanLimbGoal]): boolean =>
          goal.planted === true,
      ),
    );
    const displayed: IAutoMoviePose =
      Object.keys(plants).length === 0
        ? clamped
        : refit(clamped, plants, {}).pose;
    return posture.compression === undefined
      ? displayed
      : { ...displayed, compression: posture.compression };
  };
}
