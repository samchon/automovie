import type { IAutoMovieMotionHumanContactWindowPersonBone } from "./IAutoMovieMotionHumanContactWindowPersonBone";
import type { IAutoMovieMotionHumanContactWindowPersonRegion } from "./IAutoMovieMotionHumanContactWindowPersonRegion";

/**
 * Another person bearing the contact through one bone segment or one region.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export type IAutoMovieMotionHumanContactWindowPersonSupport =
  | IAutoMovieMotionHumanContactWindowPersonBone
  | IAutoMovieMotionHumanContactWindowPersonRegion;
