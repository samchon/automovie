import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IMotionTerm } from "./IMotionTerm";

/**
 * Solve terms into one prepared part, or refuse with the failing term's path.
 *
 * The context's `beneath` holds the parts solved before. A service moves only
 * the bones its terms name.
 */
export type MotionService<Instant extends string = string> = (
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  terms: readonly IMotionTerm<Instant>[],
) => IAutoMovieResult<
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  null
>;
