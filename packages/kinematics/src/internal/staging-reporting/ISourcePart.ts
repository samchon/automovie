import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMeasureSource } from "../motion-measuring/IMeasureSource";

/** A measure that is read during one part of a time. */
export interface ISourcePart {
  readonly interval: IAutoMovieMotionInterval;
  readonly source: IMeasureSource;
}
