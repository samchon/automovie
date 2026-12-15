import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import type { AutoMovieCoreMotionChainTwist } from "../../motion/evaluation/AutoMovieCoreMotionChainTwist";
import type { AutoMovieCoreMotionKinematics } from "../../motion/evaluation/AutoMovieCoreMotionKinematics";
import type { IFramesReader as IPrepareResolvePreparedChainFramesFramesReader } from "../motion-chain/prepare-resolve-prepared-chain-frames/IFramesReader";
import { prepareResolvePreparedChainFrames } from "../motion-chain/prepareResolvePreparedChainFrames";
import type { IPlaced } from "./IPlaced";

/**
 * The mid bone of a prepared chain, whose solve is prepared with it.
 */
export function preparePreparedPlaced(
  props: AutoMovieCoreMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  prepared: IAutoMoviePreparedChainPlant,
  rig: AutoMovieCoreMotionKinematics.IHingedChainFitRig | undefined,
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
