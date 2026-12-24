import type {
  IAutoMovieQuadraticRefinementInterval,
} from "../../../math/algebra/IAutoMovieQuadraticRefinementInterval";


/** A row of a quadratic correction's working set. */
export interface IQuadraticWorkingRow {
  /**
   * The place of its group in the groups.
   */
  place: number;

  /**
   * The group whose endpoint it holds.
   */
  group: IAutoMovieQuadraticRefinementInterval;

  /**
   * The endpoint it holds.
   */
  bound: number;

  /**
   * The original row that owns the endpoint.
   */
  owner: number;

  /**
   * Whether its multiplier may have either sign.
   */
  free: boolean;
}
