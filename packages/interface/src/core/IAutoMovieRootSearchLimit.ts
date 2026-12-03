/** The step limit ran out before the search met its tolerance. */
export interface IAutoMovieRootSearchLimit {
  /** Discriminator of a refusal. */
  success: false;

  /** The refusal kind: the search did not converge. */
  type: "limit";

  /** The last argument evaluated, in the bracket's unit. */
  at: number;

  /** The bracket's lower end when the steps ran out, in the bracket's unit. */
  low: number;

  /** The bracket's upper end when the steps ran out, in the bracket's unit. */
  high: number;
}
