import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "./HUMAN_POSTURE_LIMBS";
import { prepareRefitHumanPosture } from "./prepareRefitHumanPosture";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

/**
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
 * Parameter requested: World frames to preserve through fitting and planting.
 * Returns: The reader of the displayed pose, a fresh pose, from the posture.
 */
export function prepareDisplayHumanPosture(
  body: IAutoMovieMotionHumanBody,
  base?: IAutoMoviePose,
  requested?: readonly AutoMovieHumanoidBone[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  const refit: ReturnType<typeof prepareRefitHumanPosture> =
    prepareRefitHumanPosture(body);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMoviePose => {
    const resolved: ReturnType<typeof resolve> = resolve(posture, { base });
    const clamped: IAutoMoviePose = body.projection(resolved.pose);
    // Every fitted limb has a seed entry, including null. A refusal supplies
    // only a prefix, so retain the ordinary retry of all plants in that case.
    const partial: boolean = requested !== undefined &&
      resolved.admission?.success !== false;
    let plants: IAutoMovieMotionHumanPosture["limbs"] | undefined;
    for (const limb of HUMAN_POSTURE_LIMBS) {
      if (partial && resolved.seeds[limb] === undefined) continue;
      const goal: IAutoMovieMotionHumanPosture["limbs"][AutoMovieHumanLimb] = posture.limbs[limb];
      if (goal?.planted) (plants ??= {})[limb] = goal;
    }
    const displayed: IAutoMoviePose = plants === undefined
      ? clamped
      : refit(clamped, plants, {}).pose;
    return posture.compression === undefined
      ? displayed
      : { ...displayed, compression: posture.compression };
  };
}
