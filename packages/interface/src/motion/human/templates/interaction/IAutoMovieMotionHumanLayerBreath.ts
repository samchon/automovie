import type { IAutoMovieMotionHumanBreath } from "./IAutoMovieMotionHumanBreath";

/**
 * Quiet breathing over whatever a person does.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanLayerBreath
  extends IAutoMovieMotionHumanBreath.IOptions {
  /** The variant's tag. */
  type: "breath";
}
