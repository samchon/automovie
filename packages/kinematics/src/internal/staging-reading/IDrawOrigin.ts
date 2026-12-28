import type { IAutoMovieInstantReference } from "@automovie/interface";

/**
 * The moment inside which a number is drawn.
 *
 * A statement may name one moment in several fields. So a draw without a key goes by the text of
 * the moment and by its place in it, and all these fields mean one second.
 */
export interface IDrawOrigin {
  /** The moment. */
  readonly moment: IAutoMovieInstantReference;

  /** How many steps lead to the moment itself. */
  readonly depth: number;
}
