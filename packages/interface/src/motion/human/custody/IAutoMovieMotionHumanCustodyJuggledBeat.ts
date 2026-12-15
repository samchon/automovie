import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";

/** One throw of a juggling schedule; seconds since the juggling starts. */
export interface IAutoMovieMotionHumanCustodyJuggledBeat {
  /** The index of the thrown prop in the juggled props. */
  prop: number;

  /** The throwing hand. */
  from: AutoMovieHumanSide;

  /** The catching hand. */
  to: AutoMovieHumanSide;

  /** The second the prop leaves the hand. */
  release: number;

  /** The second the prop is caught; absent for a dropped throw. */
  catch?: number;

  /** The throw's rise above the hands, metres. */
  height: number;
}
