import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionSpeechTrack,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IPerformanceCall } from "./IPerformanceCall";

export interface ICallList {
  readonly performers: readonly string[];
  readonly calls: readonly Omit<IPerformanceCall, "entry" | "facts" | "bar">[];
  readonly cues: readonly Reader.ICue[];

  /** The lines spoken whatever the performers do. Absent: none. */
  readonly speech?: readonly ICallList.ISpeech[];
}

export namespace ICallList {
  export interface ISpeech {
    /** Its place among the performance's declared lines. */
    readonly index: number;
    readonly track: Context.IData<IAutoMovieMotionSpeechTrack>;
  }
}
