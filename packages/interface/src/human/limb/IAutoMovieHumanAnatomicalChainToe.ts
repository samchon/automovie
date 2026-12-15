import type { AutoMovieHumanSide } from "../anatomy/AutoMovieHumanSide";

/** One toe chain of one foot. */
export interface IAutoMovieHumanAnatomicalChainToe {
  /** Discriminant selecting the anatomical chain family. */
  region: "toe";
  /** Person's own anatomical side, independent of camera orientation. */
  side: AutoMovieHumanSide;
  /**
   * Digit identity within the selected hand or foot; the region determines
   * the allowed vocabulary.
   */
  digit: "hallux" | "second" | "third" | "fourth" | "fifth";
}
