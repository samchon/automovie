import type { IAutoMovieRigidTransform } from "../../../../geometry/primitive/IAutoMovieRigidTransform";

/**
 * A board's bindings (`AutoMovieMotionHumanFrame.binding`).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFrameBinding {
  /** The left foot's sole frame, world metres, +Y up out of the board. */
  left: IAutoMovieRigidTransform;

  /** The right foot's sole frame, likewise. */
  right: IAutoMovieRigidTransform;

  /** The greatest declared bite angle from flat, in degrees, when available. */
  bite: number | undefined;
}
