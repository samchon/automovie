import type { IAutoMovieMotionHumanBend } from "./IAutoMovieMotionHumanBend";

/**
 * An elbow preset given by its shares.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanResolveExplicitBend {
  /** Discriminant of the explicit shares. */
  readonly type: "shares";

  /** The elbow's shares. */
  readonly shares: IAutoMovieMotionHumanBend.IShares;

  /** Never present: explicit shares name no preset. */
  readonly name?: never;
}
