import type { IAutoMovieMotionHumanBend } from "./IAutoMovieMotionHumanBend";

/** An elbow preset given by its shares. */
export interface IAutoMovieMotionHumanResolveExplicitBend {
  /** Discriminant of the explicit shares. */
  readonly type: "shares";

  /** The elbow's shares. */
  readonly shares: IAutoMovieMotionHumanBend.IShares;

  /** Never present: explicit shares name no preset. */
  readonly name?: never;
}
