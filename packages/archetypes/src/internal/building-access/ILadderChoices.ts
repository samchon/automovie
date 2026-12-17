import type { AutoMovieArchetypeLadder } from "../../architecture/structure/AutoMovieArchetypeLadder";

/** The discrete choices a ladder is made by. */
export interface ILadderChoices {
  /** Upright or leaning rails. */
  kind: AutoMovieArchetypeLadder.Kind;
}
