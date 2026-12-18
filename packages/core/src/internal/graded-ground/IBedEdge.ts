import type { IAutoMovieHeightRule } from "@automovie/interface";

/** One side of a bed. */
export interface IBedEdge {
  /** Where it starts. */
  readonly from: IAutoMovieHeightRule.IBedCorner;

  /** Its length, metres. */
  readonly length: number;

  /** Its direction. */
  readonly tx: number;
  readonly tz: number;

  /** Its normal, away from the bed. */
  readonly nx: number;
  readonly nz: number;
}
