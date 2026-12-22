import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

export interface IRollPoint {
  readonly part: Reader.IContact["part"];
  readonly cosine: number;
  readonly sine: number;
  readonly radius: number;
}
