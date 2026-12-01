import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
} from "@automovie/interface";

import type { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";
import { orientChainEffector } from "./orientChainEffector";
import type { prepareChainFit } from "./prepareChainFit";
import { seedChainTwist } from "./seedChainTwist";

/*
 * Finish a bend-plane fit: orient its effector and give its seed the mid
 * bone's twist that orientation chose.
 */
export function orientChainBend(
  chain: prepareChainFit.IWorkspace,
  props: IAutoMovieFitChainToTargetProps,
  bend: IAutoMovieSeededChainFit,
  capture?: AutoMovieEngineMotionKinematics.IChainEffectorReading,
): IAutoMovieSeededChainFit {
  const pose: IAutoMoviePose = orientChainEffector(
    props,
    bend.pose,
    chain.prepared ?? undefined,
    chain.rig,
    capture,
  );
  return {
    pose,
    seed: seedChainTwist(bend.seed, pose, props.chain.lower),
    ...(bend.value === undefined ? {} : { value: bend.value }),
  };
}
