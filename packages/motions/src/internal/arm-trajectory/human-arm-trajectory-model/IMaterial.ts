import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

/**
 * Own support part ordinals and the posed geometry for an interior encounter.
 */
export interface IMaterial {
  /**
   * Each supported bone in the body geometry, or -1 when absent.
   */
  parts: readonly number[];
  /**
   * Actual arm and obstacle geometry at an interior encounter.
   */
  frame(a: number, t: number): IAutoMovieMotionHumanArmGeometry.IFrame;
}
