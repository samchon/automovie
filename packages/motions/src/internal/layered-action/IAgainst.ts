import type { IAutoMovieMotionHumanAgainst } from "@automovie/interface";

/**
 * An action stated for each answer to a fact of another performer's action,
 * of which the compiler performs the one the fact gives as the action is
 * entered.
 *
 * @template Action The action stated for one answer.
 */
export interface IAgainst<Action> {
  /** The fact that decides. */
  when: IAutoMovieMotionHumanAgainst;

  /** The action when the fact holds. */
  then: Action;

  /** The action when it does not. */
  otherwise: Action;
}
