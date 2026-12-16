import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

/**
 * World displacements used to screen chords in an obstacle's opening frame.
 * Under translation, the probe and obstacle displacements add by the
 * triangle inequality. A turn requires the carried endpoints themselves.
 */
export interface IHumanArmSweepStepTravel {
  /**
   * Maximum displacement of any of this link's probes, in metres.
   */
  probes(
    placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
    indices: readonly number[],
  ): number;

  /**
   * Maximum translation in metres by original shape index. Infinity disables
   * both world sphere screens when the relative frame turns.
   */
  shapes: Float64Array;
}
