import type { IAutoMovieVector3 } from "@automovie/interface";

/** What a bent line looks like across: round, or flat with the direction of its width. */
export type ILineSection = number | {
  readonly width: number;
  readonly thickness: number;
  readonly across: IAutoMovieVector3;
};
