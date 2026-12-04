import type { IAutoMovieMotionHumanRefusal } from "@automovie/interface";

import type { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Locate only refusals thrown by the step, leaving its value and other errors intact. */
export function runLocatedHumanRefusal<T>(
  where: IAutoMovieMotionHumanRefusal.IWhere,
  run: () => T,
  Refusal: typeof AutoMovieMotionHumanRefusal,
): T {
  try {
    return run();
  } catch (error) {
    throw error instanceof Refusal ? error.locate(where) : error;
  }
}
