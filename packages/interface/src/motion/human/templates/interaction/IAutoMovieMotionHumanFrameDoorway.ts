import type { IAutoMovieRigidTransform } from "../../../../geometry/primitive/IAutoMovieRigidTransform";

/**
 * A doorway's opening (`AutoMovieMotionHumanFrame.doorway`).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFrameDoorway {
  /** The middle of the sill on the near side, +Z through the opening, +Y up. */
  near: IAutoMovieRigidTransform;

  /** The middle of the sill on the far side, facing the same way. */
  far: IAutoMovieRigidTransform;

  /** Clear width, metres. */
  width: number;

  /** Clear height above the sill, metres. */
  height: number;
}
