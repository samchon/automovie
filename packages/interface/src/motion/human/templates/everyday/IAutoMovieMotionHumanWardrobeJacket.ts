import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/** Carry a held open-front jacket on, threading the other hand first. */
export interface IAutoMovieMotionHumanWardrobeJacket {
  /** The mode. */
  kind: "jacketOn";

  /** The wearable prop's scene id. */
  prop: string;

  /** The hand that already holds the jacket; the one holding it when absent. */
  hand?: AutoMovieHumanSide;
}
