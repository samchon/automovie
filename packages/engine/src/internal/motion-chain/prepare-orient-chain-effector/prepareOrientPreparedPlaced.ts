import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import type { AutoMovieEngineMotionKinematics } from "../../../motion/AutoMovieEngineMotionKinematics";
import { prepareResolvePreparedChainFrames } from "../prepareResolvePreparedChainFrames";
import type { IOrientChainEffectorSource as IPrepareOrientChainEffectorOrientChainEffectorSource } from "./IOrientChainEffectorSource";
import type { IOrientPlaced } from "./IOrientPlaced";

/**
 * The mid bone of a prepared chain, whose fixed frame is prepared with it.
 */
export function prepareOrientPreparedPlaced(
  props: IPrepareOrientChainEffectorOrientChainEffectorSource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  prepared: IAutoMoviePreparedChainPlant,
  rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig | undefined,
): (pose: IAutoMoviePose) => IOrientPlaced {
  const { lower } = prepareResolvePreparedChainFrames({
    prepared,
    jointAxes: axes,
    restFrames: props.restFrames,
    ...(rig === undefined ? {} : { rig }),
  });
  const restInverse: IAutoMovieQuaternion =
    rig?.effectorRestInverse() ??
    AutoMovieEngineQuaternion.inverse(prepared.effectorBaseRotation);
  return (pose: IAutoMoviePose): IOrientPlaced => ({
    lower: lower(pose.joints),
    restInverse,
  });
}
