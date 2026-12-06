import type {
  IAutoMovieHumanLimbReference,
  IAutoMovieQuaternion,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPrepareSupportHeldFramesLimb } from "./IPrepareSupportHeldFramesLimb";
import type { IPrepareSupportHeldFramesPrepareSupportHeldFramesHeldFramesPivot } from "./IPrepareSupportHeldFramesPrepareSupportHeldFramesHeldFramesPivot";

/**
 * The solved frames and held datum for one limb at both support keys.
 */
export interface IPrepareSupportHeldFramesHeldFrames {
  /**
   * The limb.
   */
  limb: IPrepareSupportHeldFramesLimb;

  /**
   * This limb bears on a fitted above-floor contact.
   */
  elevated: boolean;

  /**
   * The end joint's position at the key before, then after.
   */
  point: readonly [IAutoMovieVector3, IAutoMovieVector3];

  /**
   * The end joint's rotation at the key before, then after.
   */
  rotation: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion];

  /**
   * The middle joint's position at the key before, then after, the bend's
   * pole.
   */
  bend: readonly [IAutoMovieVector3, IAutoMovieVector3];

  /**
   * The limb's own upper and lower bone angles at the key before, then after:
   * the configuration the analytic fit keeps where the end and the pole leave
   * one free (the upper bone's twist), so the fitted limb is each key's own
   * at its ends.
   */
  reference: readonly [
    IAutoMovieHumanLimbReference,
    IAutoMovieHumanLimbReference,
  ];

  /**
   * The held anatomical point in the wrist or ankle frame and its world place
   * at both keys.
   */
  pivot?: IPrepareSupportHeldFramesPrepareSupportHeldFramesHeldFramesPivot;

  /**
   * The limb's swivel and bend branch at a ratio of the interval, from the
   * key before's to the key after's (`supportLimbSeed`); none for a limb
   * either key does not place on a hinged chain.
   */
  seed: ((ratio: number) => IAutoMovieSwivelSeed) | undefined;
}
