import type { IAutoMovieCompilerFilm } from "@automovie/interface";

/** Check the published grid before looking up its encoded frames by time. */
export function validRenderSchedule(schedule: IAutoMovieCompilerFilm.ISchedule): boolean {
  if (!Array.isArray(schedule.frames) || typeof schedule.terminal !== "number" ||
      !(schedule.terminal >= 0 && schedule.terminal < Infinity) ||
      ![schedule.rate?.numerator, schedule.rate?.denominator].every(
        (part) => Number.isSafeInteger(part) && part > 0,
      )) return false;
  // Cut rows include gaps and entries without any frame openings. They
  // retain the final frame bound even if a stored frame list is truncated.
  if (schedule.deliveredCut?.length) {
    let next = 0;
    for (const entry of schedule.deliveredCut) {
      const range = entry?.liveFrames;
      if (!Array.isArray(range) || range.length !== 2 || range[0] !== next ||
          !Number.isSafeInteger(range[1]) || range[1] < next) return false;
      next = range[1];
    }
    if (next !== schedule.frames.length) return false;
  }
  let previous = -Infinity;
  for (const [index, frame] of schedule.frames.entries()) {
    if (!frame || frame.index !== index || typeof frame.productionSecond !== "number" ||
        !(frame.productionSecond >= 0 && frame.productionSecond < schedule.terminal) ||
        frame.productionSecond <= previous) return false;
    previous = frame.productionSecond;
  }
  return true;
}
