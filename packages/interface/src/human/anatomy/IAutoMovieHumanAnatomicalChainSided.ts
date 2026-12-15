import type { AutoMovieHumanSide } from "./AutoMovieHumanSide";

/** A paired limb or eye chain on one anatomical side. */
export interface IAutoMovieHumanAnatomicalChainSided {
  /** Discriminant selecting the anatomical chain family. */
  region: "arm" | "leg" | "eyes";
  /** Person's own anatomical side, independent of camera orientation. */
  side: AutoMovieHumanSide;
}
