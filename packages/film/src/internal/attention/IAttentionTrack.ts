import type {
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { IAttentionStep } from "./IAttentionStep";

export interface IAttentionTrack {
  readonly index: number;
  readonly subject: string;
  readonly holds: IAutoMovieMotionInterval[];
  readonly steps: IAttentionStep[];
  previous: readonly IAutoMoviePerformanceReader.IFrame[] | null;
  /** Largest diagonal of the box around all joints so far, in metres. */
  size: number;
}
