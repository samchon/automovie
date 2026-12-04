import type {
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";
import type { prepareChainFit } from "./prepareChainFit";
import { prepareSeedChainTwist } from "../../internal/motion-chain/prepareSeedChainTwist";

/*
 * A reader that finishes a bend-plane fit: orient its effector and give its seed the mid
 * bone's twist that orientation chose.
 */
export function prepareOrientChainBend(
  chain: prepareChainFit.IWorkspace,
): (
  near: IAutoMovieSwivelNear | undefined,
  bend: IAutoMovieSeededChainFit,
  capture?: AutoMovieEngineMotionKinematics.IChainEffectorReading,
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
    capture?: AutoMovieEngineMotionKinematics.IChainEffectorReading,
  ): IAutoMovieSeededChainFit => {
    const pose: IAutoMoviePose = chain.orient(bend.pose, near, capture);
    return {
      pose,
      seed: seedTwist(bend.seed, pose),
      ...(bend.value === undefined ? {} : { value: bend.value }),
    };
  };
}
