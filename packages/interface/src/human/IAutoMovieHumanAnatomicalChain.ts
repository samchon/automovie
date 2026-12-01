import type { AutoMovieHumanSide } from "./AutoMovieHumanSide";

/** Reusable anatomical chain selection; no activity or film catalogue. */
export type IAutoMovieHumanAnatomicalChain =
  | IAutoMovieHumanAnatomicalChain.ISided
  | IAutoMovieHumanAnatomicalChain.IAxial
  | IAutoMovieHumanAnatomicalChain.IFinger
  | IAutoMovieHumanAnatomicalChain.IToe;

export namespace IAutoMovieHumanAnatomicalChain {
  /** A paired limb or eye chain on one anatomical side. */
  export interface ISided {
    /** Discriminant selecting the anatomical chain family. */
    region: "arm" | "leg" | "eyes";
    /** Person's own anatomical side, independent of camera orientation. */
    side: AutoMovieHumanSide;
  }

  /** A midline chain, which has no side. */
  export interface IAxial {
    /** Discriminant selecting the anatomical chain family. */
    region: "spine" | "neck" | "pelvis";
  }

  /** One finger chain of one hand. */
  export interface IFinger {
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

  /** One toe chain of one foot. */
  export interface IToe {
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
}
