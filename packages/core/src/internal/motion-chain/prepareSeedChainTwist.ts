import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

/**
 * A reader of a fit's seed with the mid bone's twist it chose
 * (`IAutoMovieSwivelSeed.twist`), which a prescribed placement from the seed
 * places again and a fit continued from it keeps the basin of; the seed as it
 * is where the mid bone has no twist or there is no seed.
 */
export function prepareSeedChainTwist(
  lower: AutoMovieHumanoidBone,
): (
  seed: IAutoMovieSwivelSeed | null,
  pose: IAutoMoviePose,
) => IAutoMovieSwivelSeed | null {
  return (
    seed: IAutoMovieSwivelSeed | null,
    pose: IAutoMoviePose,
  ): IAutoMovieSwivelSeed | null => {
    if (seed === null) return null;
    const twist: number | null | undefined = pose.joints.find(
      (joint: IAutoMovieJointPose): boolean => joint.bone === lower,
    )?.twist;
    return typeof twist === "number" ? { ...seed, twist } : seed;
  };
}
