import type { IAutoMovieHumanFootToeSpan } from "@automovie/interface";

import * as implementation from "../internal/digit/humanFootToeSpan";

/**
 * A toe laid on its line from its metatarsal head to its apex: its breadth
 * ({@link AutoMovieHumanFootToeBreadth}), where its tip closes
 * ({@link AutoMovieHumanFootToeCap}) and where its own sections start
 * ({@link AutoMovieHumanFootToeRoot}), composed into the sizes the toe's chain
 * is built from.
 */
export namespace AutoMovieHumanFootToeSpan {
  /** A toe's span. */
  export function of(
    input: IAutoMovieHumanFootToeSpan.IInput,
  ): IAutoMovieHumanFootToeSpan.IToe {
    return implementation.of(input);
  }
}
