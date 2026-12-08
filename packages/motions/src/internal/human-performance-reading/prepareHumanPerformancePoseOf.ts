import type {
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareReadHumanFrame } from "../frame-composition/prepareReadHumanFrame";
import type { HumanPerformanceFrameReader } from "./HumanPerformanceFrameReader";

/** Prepare the displayed pose of an already resolved performer. */
export function prepareHumanPerformancePoseOf(
  person: IAutoMovieMotionHumanSegment.IPerson,
): (t: number) => IAutoMoviePose {
  const frame: HumanPerformanceFrameReader = prepareReadHumanFrame(person);
  return (t: number): IAutoMoviePose => frame(t).pose;
}
