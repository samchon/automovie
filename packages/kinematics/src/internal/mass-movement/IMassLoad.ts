import type { IAutoMovieVector3 } from "@automovie/interface";

/** What contacts have to give. */
export interface IMassLoad {
  /** Newtons in the world. */
  readonly force: IAutoMovieVector3;

  /** Newton metres about a place that whoever holds the load knows. */
  readonly moment: IAutoMovieVector3;

  /** How far each component may be off by rounding, in the same units. Absent, the load counts as exact. */
  readonly rounding?: { readonly force: number; readonly moment: number };
}
