import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IStages } from "../staged/IStages";
import { selectTimedSpan } from "./selectTimedSpan";

/** Locate the active timed layout for one side of a staging second. */
export function selectTimedLayout(
  spans: readonly IStages.ISpan[],
  second: number,
  side?: AutoMovieCompilerSide,
): IStages.ILayout | null {
  return selectTimedSpan(spans, second, side)?.layout ?? null;
}
