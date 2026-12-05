import type { AutoMovieHumanSide } from "@automovie/interface";

/*
 * The records of `gestureAdmit`.
 */
/**
 * A gesture's admitted counts and the hands it moves.
 */
export interface IAdmittedGesture {
  /**
   * The strokes, a whole count.
   */
  cycles: number;

  /**
   * The hold at the stroke's end, seconds.
   */
  hold: number;

  /**
   * A bow's depth, degrees.
   */
  depth: number;

  /**
   * The sides the kind moves.
   */
  sides: AutoMovieHumanSide[];
}
