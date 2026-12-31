import type { IAutoMovieVector3 } from "@automovie/interface";

/** Numerical data and contact blocks in column and row order. */
export interface IBoundedValues {
  readonly rows: number;
  readonly columns: number;
  readonly blocks: readonly {
    readonly first: number;
    readonly end: number;
    readonly row: number;
    readonly limit: number;
  }[];
  readonly lower: number[];
  readonly upper: number[];
  readonly units: readonly number[];
  readonly size: number;
  readonly corners: readonly {
    readonly first: number;
    readonly contact: number;
    readonly normal: IAutoMovieVector3 | null;
  }[];
}
