import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IStages } from "../staged/IStages";
import { resolveTimedSpanAt } from "./resolveTimedSpanAt";

/** Locate the active timed span for one side of a staging second. */
export function selectTimedSpan(
  spans: readonly IStages.ISpan[],
  second: number,
  side?: AutoMovieCompilerSide,
): IStages.ISpan | null {
  return resolveTimedSpanAt(spans, second, side);
}
