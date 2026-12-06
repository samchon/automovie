import type {
  IAutoMovieCreateCompiledSlotSummary,
  IAutoMovieSummarizeCompiledSlotChunks,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createCompiledSlotSummary } from "./createCompiledSlotSummary";

export function summarizeCompiledSlotChunks(
  count: number,
  chunkSize: number,
  position: (slot: number) => IAutoMovieVector3,
): IAutoMovieSummarizeCompiledSlotChunks.IResult {
  const whole: IAutoMovieCreateCompiledSlotSummary.IResult =
    createCompiledSlotSummary();
  const chunks: IAutoMovieSummarizeCompiledSlotChunks.IResultChunk[] = [];
  for (let start: number = 0; start < count; start += chunkSize) {
    const size: number = Math.min(chunkSize, count - start);
    const chunk: IAutoMovieCreateCompiledSlotSummary.IResult =
      createCompiledSlotSummary();
    for (let slot: number = start; slot < start + size; ++slot) {
      const point: IAutoMovieVector3 = position(slot);
      chunk.add(point);
      whole.add(point);
    }
    chunks.push({
      index: chunks.length,
      start,
      count: size,
      ...chunk.finish(),
    });
  }
  return { chunks, summary: whole.finish() };
}
