import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/** Assembled bounded contact-force linear system ready for CSC scatter and QP solving. */
export interface IBoundedSystem {
  readonly rows: number;
  readonly columns: number;
  readonly entryCount: number;
  readonly entryRows: Int32Array;
  readonly entryCols: Int32Array;
  readonly entryVals: Float64Array;
  readonly lower: number[];
  readonly upper: number[];
  readonly units: readonly number[];
  readonly size: number;
  readonly corners: readonly {
    readonly first: number;
    readonly contact: number;
    readonly normal: Vector | null;
  }[];
}
