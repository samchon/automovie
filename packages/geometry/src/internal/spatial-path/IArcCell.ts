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

  /** Radians about the heading, gained evenly over the cell on top of the shortest turn. */
  readonly twist: number;
}
