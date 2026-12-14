import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import type { ICourseSample } from "./ICourseSample";
import type { ISegment } from "./ISegment";

/** Prepare phase placement before its time is read. */
export function prepareSegment(
  start: number,
  frame: (sample: ICourseSample) => IAutoMovieMotionFrameSample,
  at: (t: number) => ICourseSample,
): ISegment {
  return {
    start,
    at: (t: number): IAutoMovieMotionFrameSample => frame(at(t - start)),
  };
}
