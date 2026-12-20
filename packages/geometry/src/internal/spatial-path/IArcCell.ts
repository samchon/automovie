import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPathSpan } from "./IPathSpan";

export interface IArcCell {
  readonly span: IPathSpan;
  readonly start: number;
  readonly end: number;
  readonly low: number;
  readonly high: number;
  readonly tangent: IAutoMovieVector3;
  readonly normal: IAutoMovieVector3;
}
