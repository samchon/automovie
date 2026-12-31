import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { validRenderSchedule } from "./validRenderSchedule";

/** Require a single owner for every scheduled frame, in clock order. */
export function renderPartition(
  schedule: IAutoMovieCompilerFilm.ISchedule | undefined,
): readonly IAutoMovieCompilerFilm.IFrameDependency[] | undefined {
  const spans = schedule?.frameDependencies;
  if (!schedule || !Array.isArray(spans) || !validRenderSchedule(schedule)) return;
  let next: number = 0;
  for (const span of spans) {
    if (!span || span.startFrame !== next || typeof span.complete !== "boolean" ||
        !Number.isSafeInteger(span.endFrame) ||
        span.endFrame <= next || span.endFrame > schedule.frames.length)
      return;
    next = span.endFrame;
  }
  return next === schedule.frames.length ? spans : undefined;
}
