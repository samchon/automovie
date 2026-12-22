import type { AutoMovieHumanSide } from "@automovie/interface";

/** The hands that swing as one, and what they let go. */
export interface IReleasingHands {
  /** The hand that the delivery is written for. */
  readonly lead: AutoMovieHumanSide;
  /** The hands that keep their places about the lead hand. */
  readonly others: readonly AutoMovieHumanSide[];
  /** The released prop, absent when the hands mime the throw. */
  readonly prop?: string;
}
