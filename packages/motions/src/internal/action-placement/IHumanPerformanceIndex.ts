import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IHumanActionIndex } from "./IHumanActionIndex";

/** Locations tracked on an owned performance during placement. */
export interface IHumanPerformanceIndex {
  readonly people: Map<string, number>;
  readonly props: Map<string, number>;
  readonly anchors: Map<
    string,
    IAutoMovieMotionHumanPerformanceState.IPlacedSubject
  >;
  readonly actions: Map<IAutoMovieMotionHumanSegment.IPerson, IHumanActionIndex>;
}
