import type { IAutoMovieHumanAffineFit } from "../anatomy/IAutoMovieHumanAffineFit";
import type { AutoMovieHumanSexPair } from "../parameters/AutoMovieHumanSexPair";

/** Ear placement regressions in millimetres. */
export namespace IAutoMovieHumanEarPlace {
  /** The line on the ear length, women and men, mm. */
  export type AboveTragionOnLength =
    AutoMovieHumanSexPair<IAutoMovieHumanAffineFit>;
}
