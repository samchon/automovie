import type { IAutoMovieMotionHumanPosture } from "../posture/IAutoMovieMotionHumanPosture";

/** The contracts of a hand's open pre-shape. */
export namespace IAutoMovieMotionHumanPreshape {
  /**
   * The open pre-shape whose thumb-index aperture is the peak aperture for a
   * width. The pre-shape's angles and
   * the aperture it reaches, metres.
   */
  export interface IOpenResult {
    /** Opened finger-joint rotations in clinical degrees. */
    joints: IAutoMovieMotionHumanPosture["joints"];
    /**
     * Actual thumb-to-index opening in metres after fitting within joint
     * limits.
     */
    aperture: number;
  }
}
