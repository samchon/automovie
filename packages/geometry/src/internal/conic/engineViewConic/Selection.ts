import type { IAutoMovieViewConic } from "@automovie/interface";

/** Numeric branch data shared before either reader inverts. */
export interface Selection {
  /** Original quarter. */
  q: number;
  /** Angle within the original quarter. */
  local: number;
  /** Distance to its final end. */
  toEnd: number;
  /** Selected source quarter. */
  arc: IAutoMovieViewConic.IQuarter;
  /** Actual rational piece. */
  kind: IAutoMovieViewConic.IRay["kind"];
}
