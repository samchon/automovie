import type { IAutoMovieVector2 } from "@automovie/interface";

/** Sampled polyline span corresponding to one authored segment key. */
export interface ISampledKeyedSegment {
  readonly key: string;
  readonly index: number;
  readonly startIndex: number;
  readonly endIndex: number;
  readonly points: readonly IAutoMovieVector2[];
}
