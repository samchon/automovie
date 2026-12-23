/** Weights of the two pictures of a transition at one share of their overlap. */
export interface IAutoMovieTransitionKey {
  /**
   * Elapsed share of the overlap.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly at: number;

  /**
   * Weight of the outgoing picture, and of everything under it.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly outgoing: number;

  /**
   * Weight of the incoming picture. Together with `outgoing` at most 1. Black
   * takes the rest.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly incoming: number;
}
