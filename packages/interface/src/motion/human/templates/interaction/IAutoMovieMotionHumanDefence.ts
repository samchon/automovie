import type { IAutoMovieMotionHumanDefend } from "./IAutoMovieMotionHumanDefend";

/**
 * The parameter types of the Defence methods.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanDefence {
  /**
   * A defence preset: the kind a named defence fixes, such as the slip or the
   * high block. Spread into `defend`'s parameters with the strike it answers
   * (`against`) and, where the scene decides it, the outcome.
   */
  export interface IDefendPreset {
    /** The defence's kind, as `IAutoMovieMotionHumanDefend.IParams.kind`. */
    kind: IAutoMovieMotionHumanDefend.Kind;
  }

  /**
   * The parameters a defence row leaves to the composition: the defend law's
   * parameters without the kind its preset fixes.
   */
  export type IDefendRow = Omit<
    IAutoMovieMotionHumanDefend.IParams,
    keyof IDefendPreset
  >;
}
