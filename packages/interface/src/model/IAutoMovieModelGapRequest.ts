import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/**
 * Read the least clearance between two nonempty sets of posed solid parts.
 *
 * A clearance known only between two bounds is given as their middle, beside a finding
 * that states both.
 */
export interface IAutoMovieModelGapRequest {
  readonly type: "gap";
  readonly state: IAutoMovieModelReader.IState;
  /** Part ids. A part without physical geometry is told and left out. */
  readonly from: readonly string[];
  /** Part ids of the opposing solids. */
  readonly to: readonly string[];
}
