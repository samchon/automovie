import type { IAutoMovieMotionFrameTargetSite } from "../../frame/IAutoMovieMotionFrameTargetSite";

/**
 * A zip drawn by its pull.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandFastenZip {
  /** The variant's tag. */
  type: "zip";

  /** The pull's two opposed faces, the thumb's first. */
  pull: readonly [
    IAutoMovieMotionFrameTargetSite,
    IAutoMovieMotionFrameTargetSite,
  ];

  /** The slider's articulation on the pull's entity. */
  articulation: string;

  /** The slider's travel at the end, metres; its full travel when absent. */
  travel?: number;
}
