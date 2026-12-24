import type { IAutoMovieMotionHumanBend } from "./IAutoMovieMotionHumanBend";

/**
 * An elbow preset by its arm preset name.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanResolveNamedBend {
  /** Discriminant of the named preset. */
  readonly type: "preset";

  /** The arm preset whose shares the elbow takes. */
  readonly name: IAutoMovieMotionHumanBend.Arm;

  /** Never present: a named preset states no shares. */
  readonly shares?: never;
}
