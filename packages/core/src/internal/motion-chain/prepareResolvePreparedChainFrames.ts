import type {
  IAutoMovieChainBone,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreMotionPlanting } from "../../motion/retarget/AutoMovieCoreMotionPlanting";
import type { IFrames as IPrepareResolvePreparedChainFramesFrames } from "./prepare-resolve-prepared-chain-frames/IFrames";
import type { IFramesReader as IPrepareResolvePreparedChainFramesFramesReader } from "./prepare-resolve-prepared-chain-frames/IFramesReader";
import type { IReading } from "./prepare-resolve-prepared-chain-frames/IReading";
import { prepareEffectorRotation } from "./prepare-resolve-prepared-chain-frames/prepareEffectorRotation";
import { prepareRead } from "./prepare-resolve-prepared-chain-frames/prepareRead";
import type { IResolvePreparedChainLowerSource } from "./resolve-prepared-chain-lower/IResolvePreparedChainLowerSource";

/**
 * Readers of a fitted chain's mid and effector frames without walking unrelated
 * bones. The root transform, ancestor pose and fixed intermediate joints must
 * match preparation; only the three chain articulations may differ. Clinical
 * tables must be the actual skeleton-merged tables used to prepare and fit the
 * chain.
 */
export function prepareResolvePreparedChainFrames(
  source: IResolvePreparedChainLowerSource,
): IPrepareResolvePreparedChainFramesFramesReader {
  const { prepared } = source;
  const read: (joints: readonly IAutoMovieJointPose[]) => IReading =
    prepareRead(source);
  const effectorRotation: (reading: IReading) => IAutoMovieQuaternion =
    prepareEffectorRotation(prepared);
  const effectorOf: (lower: IAutoMovieChainBone) => IAutoMovieVector3 =
    AutoMovieCoreMotionPlanting.prepareResolvePreparedChainEffector(prepared);
  return {
    frames: (
      joints: readonly IAutoMovieJointPose[],
    ): IPrepareResolvePreparedChainFramesFrames => {
      const reading: IReading = read(joints);
      return {
        lower: reading.lower,
        effector: {
          worldPosition: effectorOf(reading.lower),
          worldRotation: effectorRotation(reading),
        },
      };
    },
    lower: (joints: readonly IAutoMovieJointPose[]): IAutoMovieChainBone =>
      read(joints).lower,
    rotation: (joints: readonly IAutoMovieJointPose[]): IAutoMovieQuaternion =>
      effectorRotation(read(joints)),
  };
}
