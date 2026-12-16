import type { IAutoMovieConstructionSource } from "@automovie/interface";

/** A generating section at the selected chart station. */
export interface IConstructionSectionSample {
  readonly type: "section";
  /** Exact declaration occurrence, independent of its textual name. */
  readonly source: IAutoMovieConstructionSource;
  /** Native loft station in millimetres. */
  readonly station: number;
  /** Ordered phases in radians. */
  readonly phases: readonly number[];
}
