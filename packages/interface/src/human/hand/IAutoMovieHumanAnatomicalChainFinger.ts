import type { AutoMovieHumanSide } from "../anatomy/AutoMovieHumanSide";

/** One finger chain of one hand. */
export interface IAutoMovieHumanAnatomicalChainFinger {
  /** Discriminant selecting the anatomical chain family. */
  region: "finger";
  /** Person's own anatomical side, independent of camera orientation. */
  side: AutoMovieHumanSide;
  /**
   * Digit identity within the selected hand or foot; the region determines
   * the allowed vocabulary.
   */
  digit: "thumb" | "index" | "middle" | "ring" | "little";
}
