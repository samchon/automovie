import type { IAutoMovieMotionHumanHandToFace } from "../../hand/IAutoMovieMotionHumanHandToFace";

/**
 * Fanning with a prop already in hand, away from the cheek.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFanSelfHeld extends Pick<
  IAutoMovieMotionHumanHandToFace.IParams,
  "hand" | "hold" | "manner"
> {
  /** The held fan's subject ID. */
  prop: string;

  /** The working site on the fan. */
  point: string;

  /** Clearance in metres, measured out from the cheek along its normal. */
  distance: number;
}
