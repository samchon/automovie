import type { IAutoMovieHumanAnatomicalChainAxial } from "./IAutoMovieHumanAnatomicalChainAxial";
import type { IAutoMovieHumanAnatomicalChainFinger } from "../hand/IAutoMovieHumanAnatomicalChainFinger";
import type { IAutoMovieHumanAnatomicalChainSided } from "./IAutoMovieHumanAnatomicalChainSided";
import type { IAutoMovieHumanAnatomicalChainToe } from "../limb/IAutoMovieHumanAnatomicalChainToe";

/** Reusable anatomical chain selection; no activity or film catalogue. */
export type IAutoMovieHumanAnatomicalChain =
  | IAutoMovieHumanAnatomicalChainSided
  | IAutoMovieHumanAnatomicalChainAxial
  | IAutoMovieHumanAnatomicalChainFinger
  | IAutoMovieHumanAnatomicalChainToe;
