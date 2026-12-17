import type { IAutoMovieConstructionSource } from "@automovie/interface";

/** A generating point at the selected chart station. */
export interface IConstructionPointSample {
  readonly type: "point";
  /** Exact declaration occurrence, independent of its textual name. */
  readonly source: IAutoMovieConstructionSource;
  /** Native loft station in millimetres. */
  readonly station: number;
  /** Phase in radians. */
  readonly phase: number;
}
