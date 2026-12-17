import type { IAutoMovieHumanAnatomicalChainFinger } from "../hand/IAutoMovieHumanAnatomicalChainFinger";
import type { IAutoMovieHumanAnatomicalChainToe } from "../limb/IAutoMovieHumanAnatomicalChainToe";
import type { IAutoMovieHumanAnatomicalChainAxial } from "./IAutoMovieHumanAnatomicalChainAxial";
import type { IAutoMovieHumanAnatomicalChainSided } from "./IAutoMovieHumanAnatomicalChainSided";

/** Reusable anatomical chain selection; no activity or film catalogue. */
export type IAutoMovieHumanAnatomicalChain =
  | IAutoMovieHumanAnatomicalChainSided
  | IAutoMovieHumanAnatomicalChainAxial
  | IAutoMovieHumanAnatomicalChainFinger
  | IAutoMovieHumanAnatomicalChainToe;
