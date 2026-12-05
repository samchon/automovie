import type { AutoMovieHumanoidBone, IAutoMovieJointAxes, IAutoMoviePreparedChainPlant, IAutoMoviePose } from "@automovie/interface";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import { prepareResolvePreparedChainFrames } from "../motion-chain/prepareResolvePreparedChainFrames";
import type { IFramesReader as IPrepareResolvePreparedChainFramesFramesReader } from "../motion-chain/prepare-resolve-prepared-chain-frames/IFramesReader";

import type { AutoMovieEngineMotionChainTwist } from "../../motion/AutoMovieEngineMotionChainTwist";
import type { IPlaced } from "./IPlaced";

/**
 * The mid bone of a prepared chain, whose solve is prepared with it.
 */
export function preparePreparedPlaced(
  props: AutoMovieEngineMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  prepared: IAutoMoviePreparedChainPlant,
  rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig | undefined,
): (pose: IAutoMoviePose) => IPlaced {
  const frames: IPrepareResolvePreparedChainFramesFramesReader =
    prepareResolvePreparedChainFrames({
      prepared,
      jointAxes: axes,
      restFrames: props.restFrames,
      ...(rig === undefined ? {} : { rig }),
    });
  return (pose: IAutoMoviePose): IPlaced => ({
    world: frames.lower(pose.joints),
  });
}
