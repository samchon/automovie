import type {
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import type { IWorkspace as IPrepareChainFitWorkspace } from "./prepare-chain-fit/IWorkspace";
import { prepareSeedChainTwist } from "./prepareSeedChainTwist";

/**
 * A reader that finishes a bend-plane fit: orient its effector and give its seed the mid
 * bone's twist that orientation chose.
 */
export function prepareOrientChainBend(
  chain: IPrepareChainFitWorkspace,
): (
  near: IAutoMovieSwivelNear | undefined,
  bend: IAutoMovieSeededChainFit,
  capture?: AutoMovieGeometryMotionKinematics.IChainEffectorReading,
) => IAutoMovieSeededChainFit {
  const seedTwist: (
    seed: IAutoMovieSwivelSeed | null,
    pose: IAutoMoviePose,
  ) => IAutoMovieSwivelSeed | null = prepareSeedChainTwist(
    chain.props.chain.lower,
  );
  return (
    near: IAutoMovieSwivelNear | undefined,
    bend: IAutoMovieSeededChainFit,
    capture?: AutoMovieGeometryMotionKinematics.IChainEffectorReading,
  ): IAutoMovieSeededChainFit => {
    const pose: IAutoMoviePose = chain.orient(bend.pose, near, capture);
    if (bend.seed === null)
      return pose === bend.pose ? bend : { ...bend, pose };
    return {
      pose,
      seed: seedTwist(bend.seed, pose),
      ...(bend.value === undefined ? {} : { value: bend.value }),
    };
  };
}
