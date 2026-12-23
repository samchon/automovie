import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";
import type { IAutoMovieMotionHumanContactWindow } from "./IAutoMovieMotionHumanContactWindow";

/**
 * A person's surface region bearing the contact.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanContactWindowPersonRegion
  extends IAutoMovieMotionHumanContactWindow.IPersonSupport {
  /** Discriminant of the region support. */
  type: "region";

  /** The supporting person's region that bears the contact. */
  region: AutoMovieHumanoidRegion;

  /** Never present: a region support names no bone. */
  bone?: never;
}
