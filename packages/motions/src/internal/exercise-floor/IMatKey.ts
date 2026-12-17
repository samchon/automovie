import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import type { IMatPose } from "./IMatPose";

/**
 * One keyed stance of a mat exercise's repetition, with the posture it stays
 * nearest or the outcomes its body meets.
 */
export interface IMatKey extends IMatPose {
  /** The event, suffixed with the one-based repetition. */
  name: string;

  /** The parts bearing in the key. */
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[];

  /** The parts let go in the key; none when absent. */
  free?: readonly IAutoMovieMotionHumanSupport.Part[];

  /** Seconds of the move into the key; the mat's one second when absent. */
  seconds?: number;

  /** Whether the occurrence's hold follows the key. */
  top?: boolean;
}
