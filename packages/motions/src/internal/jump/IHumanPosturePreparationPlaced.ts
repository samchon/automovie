import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import type { IHumanPosturePreparationSource } from "../body-kinematics/IHumanPosturePreparationSource";

/**
 * A posture placed from a preparation, and its solve placed with it.
 */
export interface IHumanPosturePreparationPlaced {
  /**
   * The placed authoring.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The preparation's source.
   */
  source: IHumanPosturePreparationSource;

  /**
   * The placed posture's solve: the source's solve moved with the posture
   * where the source is placeable, the posture's own solve otherwise.
   */
  readonly solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded;
}
