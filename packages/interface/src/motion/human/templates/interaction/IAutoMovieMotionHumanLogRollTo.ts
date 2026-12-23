import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanLogRoll } from "./IAutoMovieMotionHumanLogRoll";

/**
 * A roll to a named floor point.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanLogRollTo
  extends IAutoMovieMotionHumanLogRoll.IBase {
  /** Discriminant of the roll to a place. */
  type: "to";

  /** The floor point the pelvis rolls to, along the side rolled toward. */
  to: IAutoMovieVector3;

  /** Never present: the place sets the half turns. */
  halfTurns?: never;
}
