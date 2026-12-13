import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { HumanPerformanceFrameReader } from "../human-performance-reading/HumanPerformanceFrameReader";

/** One nested fit in the resolving performance, with bounds in film seconds. */
export interface IHumanPlacementBasis {
  person: IAutoMovieMotionHumanSegment.IPerson;
  previous: IHumanPlacementBasis | undefined;
  read: HumanPerformanceFrameReader;
  start: number;
  end: number;
  borrowed: boolean;
}
