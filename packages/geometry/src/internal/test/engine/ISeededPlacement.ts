import type { IAutoMovieVector3 } from "@automovie/interface";

/** A size, a turn and a move that carry a plain case somewhere else. */
export interface ISeededPlacement {
  /** Factor of every length. */
  readonly factor: number;

  /** Largest absolute coordinate of the move, metres. */
  readonly reach: number;

  /** Turn a direction, its length kept. */
  readonly turn: (direction: IAutoMovieVector3) => IAutoMovieVector3;

  /** Size, turn and move a point. */
  readonly place: (point: IAutoMovieVector3) => IAutoMovieVector3;
}
