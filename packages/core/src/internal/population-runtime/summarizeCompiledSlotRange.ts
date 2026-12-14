import type {
  IAutoMovieCreateCompiledSlotSummary,
  IAutoMoviePlacementSummary,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createCompiledSlotSummary } from "./createCompiledSlotSummary";

export function summarizeCompiledSlotRange(
  start: number,
  count: number,
  position: (slot: number) => IAutoMovieVector3,
): IAutoMoviePlacementSummary {
  const summary: IAutoMovieCreateCompiledSlotSummary.IResult =
    createCompiledSlotSummary();
  for (let slot: number = start; slot < start + count; ++slot) {
    const point: IAutoMovieVector3 = position(slot);
    summary.add(point);
  }
  return summary.finish();
}
