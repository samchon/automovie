import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Read the least clearance between two nonempty sets of posed solid parts. */
export interface IAutoMovieModelGapRequest {
  readonly type: "gap";
  readonly state: IAutoMovieModelReader.IState;
  /** Part ids. Refuse any part without physical geometry. */
  readonly from: readonly string[];
  /** Part ids of the opposing solids. */
  readonly to: readonly string[];
}
