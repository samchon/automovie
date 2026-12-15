import type { IAutoMovieMotionHumanCoverBreach } from "./IAutoMovieMotionHumanCoverBreach";
import type { IAutoMovieMotionHumanCoverPeek } from "./IAutoMovieMotionHumanCoverPeek";
import type { IAutoMovieMotionHumanCoverSidle } from "./IAutoMovieMotionHumanCoverSidle";
import type { IAutoMovieMotionHumanCoverWindow } from "./IAutoMovieMotionHumanCoverWindow";

/** Authoring inputs for peeking from, hiding behind and breaching cover. */
export namespace IAutoMovieMotionHumanCover {
  /** Which way the body faces the wall it sidles along. */
  export type Against = "back" | "chest";

  /** Parameters: one of the four cover moves. */
  export type IParams =
    | IAutoMovieMotionHumanCoverPeek
    | IAutoMovieMotionHumanCoverSidle
    | IAutoMovieMotionHumanCoverWindow
    | IAutoMovieMotionHumanCoverBreach;
}
