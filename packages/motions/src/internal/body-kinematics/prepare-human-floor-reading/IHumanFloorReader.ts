import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type {
  IHumanFloorReadingReading,
} from "../../floor-support/IHumanFloorReadingReading";

/**
 * A body's floor reading: each bearing part's shapes and the reader of a
 * posture.
 */
export interface IHumanFloorReader {
  /**
   * Each bearing part's shapes, by their order among the shapes of the bones
   * the body has.
   */
  members: number[][];

  /**
   * The reading of a posture.
   */
  read: (posture: IAutoMovieMotionHumanPosture) => IHumanFloorReadingReading;
}
